import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { ReportsClient } from './reports';

@Injectable({ providedIn: 'root' })
export class ReportsService {
  readonly client = new ReportsClient(inject(AuthService).session);
}
