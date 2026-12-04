import { createHash, randomBytes } from 'node:crypto';

export const sessionDurations = Object.freeze({
  accessMs: 15 * 60 * 1000, refreshMs: 7 * 24 * 60 * 60 * 1000,
  sessionMs: 30 * 24 * 60 * 60 * 1000, resetMs: 15 * 60 * 1000,
  reauthenticationMs: 5 * 60 * 1000,
});
export function createOpaqueToken(): string { return randomBytes(32).toString('base64url'); }
export function isOpaqueToken(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value)
    && Buffer.from(value, 'base64url').toString('base64url') === value;
}
// Solo este resultado se persistirá; los tokens originales se entregarán por HTTPS.
export function hashOpaqueToken(token: string): string {
  if (!isOpaqueToken(token)) throw Error('INVALID_OPAQUE_TOKEN');
  return createHash('sha256').update(token, 'ascii').digest('hex');
}
function instant(date: Date): number {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) throw Error('INVALID_AUTH_CLOCK');
  return date.getTime();
}
export function sessionDeadline(now = new Date()): Date {
  const result = new Date(instant(now) + sessionDurations.sessionMs);
  instant(result);
  return result;
}
export function createSessionCredentials(absoluteExpiry: Date, now = new Date()) {
  const start = instant(now), absolute = instant(absoluteExpiry);
  if (absolute <= start || absolute > start + sessionDurations.sessionMs) throw Error('INVALID_SESSION_DEADLINE');
  const access = createOpaqueToken(), refresh = createOpaqueToken();
  return {
    response: {
      access_token: access, refresh_token: refresh,
      access_expires_at: new Date(Math.min(start + sessionDurations.accessMs, absolute)).toISOString(),
      refresh_expires_at: new Date(Math.min(start + sessionDurations.refreshMs, absolute)).toISOString(),
      session_expires_at: new Date(absolute).toISOString(),
    },
    persistence: { accessHash: hashOpaqueToken(access), refreshHash: hashOpaqueToken(refresh) },
  };
}
