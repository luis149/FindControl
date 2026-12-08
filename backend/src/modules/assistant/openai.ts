import type { AiBudget } from './budget.js';
import type { AssistantEngine } from './contracts.js';
import { assistantAnswer, assistantQuestion } from './values.js';
import { assistantInstructions as instructions, assistantOutputSchema as schema } from './prompt.js';

export interface OpenAiConfig { apiKey: string; model: string; dailyLimit: number; maxOutputTokens: number }
async function readOutput(response: Response): Promise<unknown> {
  if (!response.ok) { await response.body?.cancel(); throw Error('AI_PROVIDER_FAILED'); }
  if (!response.body) throw Error('AI_INVALID_RESPONSE');
  const reader = response.body.getReader(), chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      size += item.value.byteLength;
      if (size > 64 * 1024) throw Error('AI_INVALID_RESPONSE');
      chunks.push(item.value);
    }
    const data: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!data || typeof data !== 'object' || !('status' in data) || data.status !== 'completed'
      || !('output' in data) || !Array.isArray(data.output)) throw Error('AI_INVALID_RESPONSE');
    const texts: string[] = [];
    for (const message of data.output as unknown[]) {
      if (!message || typeof message !== 'object' || !('type' in message)) throw Error('AI_INVALID_RESPONSE');
      if (message.type === 'reasoning') continue;
      if (message.type !== 'message' || !('role' in message) || message.role !== 'assistant'
        || !('content' in message) || !Array.isArray(message.content)) throw Error('AI_INVALID_RESPONSE');
      for (const part of message.content as unknown[]) {
        if (!part || typeof part !== 'object' || !('type' in part) || part.type !== 'output_text'
          || !('text' in part) || typeof part.text !== 'string') throw Error('AI_INVALID_RESPONSE');
        texts.push(part.text);
      }
    }
    if (texts.length !== 1 || Buffer.byteLength(texts[0]!) > 12000) throw Error('AI_INVALID_RESPONSE');
    return JSON.parse(texts[0]!);
  } finally { await reader.cancel().catch(() => {}); for (const chunk of chunks) chunk.fill(0); }
}
/** Solo REST nativo Node; no SDK, herramientas, conversaciones remotas o reintentos. */
export function createOpenAiAssistant(config: OpenAiConfig, budget: AiBudget,
  options: { fetcher?: typeof fetch; timeoutMs?: number } = {}): AssistantEngine {
  const fetcher = options.fetcher ?? fetch, timeoutMs = options.timeoutMs ?? 10000;
  if (timeoutMs < 1 || timeoutMs > 10000) throw Error('AI_INVALID_CONFIGURATION');
  let closed = false, active: AbortController | undefined, pending: Promise<unknown> | undefined;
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
          const response = await fetcher('https://api.openai.com/v1/responses', {
            method: 'POST', redirect: 'error', credentials: 'omit', signal: combined,
            headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: config.model, store: false, instructions,
              input: [{ role: 'user', content: input }], max_output_tokens: config.maxOutputTokens,
              text: { format: { type: 'json_schema', name: 'financial_guidance', strict: true, schema } } }),
          });
          const answer = assistantAnswer(await readOutput(response));
          if (combined.aborted) throw Error('AI_CANCELLED');
          return answer;
        } catch (error) {
          if (error instanceof Error && error.message === 'AI_LIMIT_REACHED') throw Error('AI_LIMIT_REACHED');
          throw Error(combined.aborted ? 'AI_CANCELLED' : 'AI_PROVIDER_FAILED');
        } finally { clearTimeout(timer); active = undefined; }
      })();
      return pending as Promise<ReturnType<typeof assistantAnswer>>;
    },
    async close() {
      closed = true; active?.abort(); await pending?.catch(() => {}); await budget.close();
    },
  };
}
