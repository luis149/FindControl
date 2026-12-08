import type { AiBudget } from './budget.js';
import type { AssistantAnswer, AssistantEngine } from './contracts.js';
import { assistantInstructions, assistantOutputSchema } from './prompt.js';
import { assistantAnswer, assistantQuestion } from './values.js';
import { validGeminiKey } from './credentials.js';

export interface GeminiConfig { apiKey: string; model: string; dailyLimit: number; maxOutputTokens: number }
async function readOutput(response: Response): Promise<AssistantAnswer> {
  if (!response.ok) { await response.body?.cancel(); throw Error('AI_PROVIDER_FAILED'); }
  if (!response.body) throw Error('AI_INVALID_RESPONSE');
  const reader = response.body.getReader(), chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      size += item.value.byteLength;
      if (size > 64 * 1024 || chunks.length >= 1024) throw Error('AI_INVALID_RESPONSE');
      chunks.push(item.value);
    }
    const data: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!data || typeof data !== 'object' || !('status' in data) || data.status !== 'completed'
      || !('steps' in data) || !Array.isArray(data.steps)) throw Error('AI_INVALID_RESPONSE');
    const texts: string[] = [];
    for (const step of data.steps as unknown[]) {
      if (!step || typeof step !== 'object' || !('type' in step)) throw Error('AI_INVALID_RESPONSE');
      if (step.type === 'thought') continue; // No registrar ni devolver razonamiento.
      if (step.type !== 'model_output' || !('content' in step) || !Array.isArray(step.content)) throw Error('AI_INVALID_RESPONSE');
      for (const part of step.content as unknown[]) {
        if (!part || typeof part !== 'object' || !('type' in part) || part.type !== 'text'
          || !('text' in part) || typeof part.text !== 'string') throw Error('AI_INVALID_RESPONSE');
        texts.push(part.text);
      }
    }
    if (texts.length !== 1 || Buffer.byteLength(texts[0]!) > 12000) throw Error('AI_INVALID_RESPONSE');
    return assistantAnswer(JSON.parse(texts[0]!) as unknown);
  } finally { await reader.cancel().catch(() => {}); for (const chunk of chunks) chunk.fill(0); }
}
/** Interactions REST sin SDK: endpoint fijo, clave solo header, sin herramientas ni fallback. */
export function createGeminiAssistant(config: GeminiConfig, budget: AiBudget,
  options: { fetcher?: typeof fetch; timeoutMs?: number } = {}): AssistantEngine {
  const fetcher = options.fetcher ?? fetch, timeoutMs = options.timeoutMs ?? 10000;
  if (!validGeminiKey(config.apiKey) || !/^gemini-[a-z0-9.-]{1,72}$/.test(config.model)
    || !Number.isInteger(config.dailyLimit) || config.dailyLimit < 1 || config.dailyLimit > 10
    || !Number.isInteger(config.maxOutputTokens) || config.maxOutputTokens < 300 || config.maxOutputTokens > 1200
    || !Number.isFinite(timeoutMs) || timeoutMs < 1 || timeoutMs > 10000) throw Error('AI_INVALID_CONFIGURATION');
  let closed = false, active: AbortController | undefined, pending: Promise<AssistantAnswer> | undefined;
  return {
    get available() { return !closed; },
    async analyze(context, question, signal) {
      if (closed) throw Error('AI_NOT_CONFIGURED');
      if (active) throw Error('AI_BUSY');
      if (signal.aborted) throw Error('AI_CANCELLED');
      const input = JSON.stringify({ question: assistantQuestion(question), financial_summary: context });
      if (Buffer.byteLength(input) > 8000) throw Error('AI_INVALID_CONTEXT');
      const controller = new AbortController(); active = controller;
      const combined = AbortSignal.any([signal, controller.signal]);
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      pending = (async () => {
        try {
          await budget.reserve();
          if (combined.aborted) throw Error('AI_CANCELLED');
          const response = await fetcher('https://generativelanguage.googleapis.com/v1beta/interactions', {
            method: 'POST', redirect: 'error', credentials: 'omit', signal: combined,
            headers: { 'x-goog-api-key': config.apiKey, 'Content-Type': 'application/json', 'Api-Revision': '2026-05-20' },
            body: JSON.stringify({ model: config.model, store: false, stream: false, background: false,
              system_instruction: assistantInstructions, input,
              generation_config: { max_output_tokens: config.maxOutputTokens, thinking_summaries: 'none', tool_choice: 'none' },
              response_format: { type: 'text', mime_type: 'application/json', schema: assistantOutputSchema } }),
          });
          const answer = await readOutput(response);
          if (combined.aborted) throw Error('AI_CANCELLED');
          return answer;
        } catch (error) {
          if (error instanceof Error && error.message === 'AI_LIMIT_REACHED') throw Error('AI_LIMIT_REACHED');
          throw Error(combined.aborted ? 'AI_CANCELLED' : 'AI_PROVIDER_FAILED');
        } finally { clearTimeout(timer); active = undefined; }
      })();
      return pending;
    },
    async close() { closed = true; active?.abort(); await pending?.catch(() => {}); await budget.close(); },
  };
}
