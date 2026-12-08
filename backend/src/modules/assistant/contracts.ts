export interface FinancialContext {
  month: string;
  currency: 'USD';
  income: string;
  expense: string;
  net: string;
  categories: { name: string; amount: string }[];
}
export interface AssistantAnswer { summary: string; suggestions: string[] }
export interface AssistantEngine {
  readonly available: boolean;
  analyze(context: FinancialContext, question: string, signal: AbortSignal): Promise<AssistantAnswer>;
  close(): Promise<void>;
}
export const disabledAssistant: AssistantEngine = {
  available: false,
  analyze: () => Promise.reject(Error('AI_NOT_CONFIGURED')),
  close: () => Promise.resolve(),
};
export const educationalNotice = 'Orientación educativa generada por IA; puede contener errores. No es asesoría financiera ni ejecuta operaciones.';
