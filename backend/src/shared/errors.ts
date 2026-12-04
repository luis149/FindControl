export class ApiError extends Error {
  constructor(readonly statusCode: number, readonly publicCode: string, readonly publicMessage: string) {
    super(publicCode);
  }
}
export function errorBody(code: string, message: string, requestId: string) {
  return { error: { code, message }, request_id: requestId };
}
