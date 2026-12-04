// Doble de repositorio EXPLÍCITO. No certifica PostgreSQL ni locks reales.
export class RecoveryFixture {
  email = 'persona@example.test';
  active = true;
  resets = new Map();
  passwordHash;
  revoked = false;
  calls = 0;
  async createReset(email, hash) {
    this.calls++;
    if (email !== this.email || !this.active) return false;
    for (const entry of this.resets.values()) if (!entry.used) entry.invalidated = true;
    this.resets.set(hash, { expires: Date.now() + 900000, used: false, invalidated: false });
    return true;
  }
  async invalidateReset(hash) {
    const entry = this.resets.get(hash);
    if (entry && !entry.used) entry.invalidated = true;
  }
  async consumeReset(hash, passwordHash) {
    const entry = this.resets.get(hash);
    if (!entry || !this.active || entry.expires <= Date.now() || entry.used || entry.invalidated) return false;
    entry.used = true; this.passwordHash = passwordHash; this.revoked = true;
    return true;
  }
}
