import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { LedgerClient, LedgerWrites } from './ledger';

@Injectable({ providedIn: 'root' })
export class LedgerService {
  private readonly auth = inject(AuthService);
  readonly client = new LedgerClient(this.auth.session);
  readonly writes = new LedgerWrites(this.auth.session);
}
