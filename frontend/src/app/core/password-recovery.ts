import { ApiClient, ApiFailure } from './api-client.js';

export function recoveryToken(link: string, approvedOrigin: string): string {
  if (link.length > 2048) throw new ApiFailure(422);
  let url: URL;
  try { url = new URL(link); } catch { throw new ApiFailure(422); }
  if (url.protocol !== 'https:' || url.origin !== approvedOrigin
    || url.username || url.password || url.pathname !== '/reset-password' || url.search) throw new ApiFailure(422);
  const match = /^#token=([A-Za-z0-9_-]{43})$/.exec(url.hash);
  const token = match?.[1];
  // 32 bytes base64url: últimos dos bits del último carácter deben ser cero.
  if (!token || !'AEIMQUYcgkosw048'.includes(token.at(-1) ?? '')) throw new ApiFailure(422);
  return token;
}
export function validNewPassword(value: string): boolean {
  const count = [...value].length;
  return count >= 15 && count <= 128 && new TextEncoder().encode(value).length <= 512
    && !/[\uD800-\uDFFF]/u.test(value);
}
export async function confirmRecovery(api: ApiClient, link: string, password: string, confirmation: string): Promise<void> {
  if (!validNewPassword(password) || password !== confirmation) throw new ApiFailure(422);
  const token = recoveryToken(link, api.origin);
  // Sin Bearer, query ni reintento automático. El servidor conserva autoridad.
  await api.request('/auth/password-reset/confirm', 'POST', { token, new_password: password });
}
