import { readCsvResponse } from './csv-export.js';
import { ApiFailure } from './api-failure.js';
export { ApiFailure } from './api-failure.js';

export type ApiPath = '/auth/login' | '/auth/register' | '/auth/refresh' | '/auth/logout'
  | '/auth/password-reset/request' | '/auth/password-reset/confirm' | '/me'
  | '/categories' | `/categories/${string}` | '/transactions' | `/transactions/${string}`
  | '/budgets' | `/budgets/${string}` | '/goals' | `/goals/${string}`
  | '/notifications' | `/notifications/${string}` | '/me/preferences' | '/dashboard' | '/reports/summary' | '/reports/transactions.csv'
  | '/receipts/ocr' | '/receipts/extract' | '/assistant/status' | '/assistant/analyze';
export type ApiMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';
export interface ApiOptions { query?: Record<string, string>; key?: string; signal?: AbortSignal }
export class ApiClient {
  readonly origin: string;
  constructor(origin: string, private readonly transport: typeof fetch = fetch) {
    const url = new URL(origin);
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      throw new Error('INVALID_API_ORIGIN');
    }
    this.origin = url.origin;
  }
  async request(path: ApiPath, method: ApiMethod, body?: object, access?: string, options: ApiOptions = {}): Promise<unknown> {
    // Defensa adicional frente a redirecciones/URLs arbitrarias en tiempo de ejecución.
    const allowed: readonly string[] = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout', '/auth/password-reset/request', '/auth/password-reset/confirm', '/me'];
    const uuid = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
    const financial = new RegExp(`^/(?:categories|transactions)(?:/${uuid})?$`).test(path)
      || new RegExp(`^/categories/${uuid}/reassign$`).test(path);
    const planning = new RegExp(`^/(?:budgets|goals|notifications)(?:/${uuid})?$`).test(path)
      || new RegExp(`^/goals/${uuid}/entries$`).test(path) || path === '/me/preferences';
    const csv = path === '/reports/transactions.csv';
    const reporting = path === '/dashboard' || path === '/reports/summary' || csv;
    const receipt = path === '/receipts/ocr' || path === '/receipts/extract';
    const assistant = path === '/assistant/status' || path === '/assistant/analyze';
    if (!allowed.includes(path) && !financial && !planning && !reporting && !receipt && !assistant) throw new Error('INVALID_API_PATH');
    if (assistant && (options.key !== undefined || path === '/assistant/status' && (method !== 'GET' || body !== undefined)
      || path === '/assistant/analyze' && (method !== 'POST' || body === undefined))) throw new Error('INVALID_API_METHOD');
    if (receipt && (options.key !== undefined || path === '/receipts/ocr' && (method !== 'GET' || body !== undefined)
      || path === '/receipts/extract' && (method !== 'POST' || body === undefined))) throw new Error('INVALID_API_METHOD');
    if (reporting && (method !== 'GET' || body !== undefined || options.key !== undefined)) throw new Error('INVALID_API_METHOD');
    if (planning) {
      const methods = path === '/me/preferences' || new RegExp(`^/notifications/${uuid}$`).test(path) ? ['GET', 'PATCH']
        : path === '/notifications' ? ['GET']
        : new RegExp(`^/goals/${uuid}/entries$`).test(path) || ['/budgets', '/goals'].includes(path) ? ['GET', 'POST']
        : ['GET', 'PATCH', 'DELETE'];
      if (!methods.includes(method) || new RegExp(`^/notifications/${uuid}$`).test(path) && method === 'GET') throw new Error('INVALID_API_METHOD');
    }
    const query = new URLSearchParams();
    const allowedQuery = path === '/categories' ? ['type', 'active', 'limit', 'cursor']
      : path === '/transactions' ? ['from', 'to', 'type', 'category_id', 'q', 'limit', 'cursor']
      : path === '/budgets' ? ['month', 'limit', 'cursor'] : path === '/notifications' ? ['unread', 'limit', 'cursor']
      : path === '/goals' || new RegExp(`^/goals/${uuid}/entries$`).test(path) ? ['limit', 'cursor']
      : path === '/dashboard' ? ['month'] : path === '/reports/summary' ? ['from', 'to', 'type', 'category_id']
      : csv ? ['from', 'to', 'type', 'category_id', 'q'] : [];
    for (const [key, value] of Object.entries(options.query ?? {})) {
      if (!allowedQuery.includes(key)) throw new Error('INVALID_API_QUERY');
      query.set(key, value);
    }
    if (options.key && !new RegExp(`^${uuid}$`).test(options.key)) throw new Error('INVALID_OPERATION_KEY');
    const headers: Record<string, string> = { Accept: csv ? 'text/csv' : 'application/json' };
    if (body) headers['Content-Type'] = 'application/json';
    if (access) headers['Authorization'] = `Bearer ${access}`;
    if (options.key) headers['Idempotency-Key'] = options.key;
    const timeout = AbortSignal.timeout(receipt ? 30000 : 15000);
    const cancellation = options.signal ? new AbortController() : undefined;
    const abort = () => cancellation?.abort();
    if (cancellation) {
      timeout.addEventListener('abort', abort, { once: true });
      options.signal?.addEventListener('abort', abort, { once: true });
      if (options.signal?.aborted) abort();
    }
    try {
    let response: Response;
    try {
      // No invocar fetch como método de ApiClient: WebView puede rechazar el
      // receptor `this` ajeno a Window con TypeError: Illegal invocation.
      const transport = this.transport;
      response = await transport(`${this.origin}/v1${path}${query.size ? `?${query}` : ''}`, {
        method, headers, ...(body ? { body: JSON.stringify(body) } : {}),
        credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
        signal: cancellation?.signal ?? timeout,
      });
    } catch { throw new ApiFailure(0); }
    if (!response.ok) throw new ApiFailure(response.status);
    if (csv) return readCsvResponse(response);
    if (response.status === 204) return undefined;
    try { return await response.json() as unknown; }
    catch { throw new ApiFailure(502); }
    } finally {
      timeout.removeEventListener('abort', abort); options.signal?.removeEventListener('abort', abort);
    }
  }
}
export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
