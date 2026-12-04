import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { PlanningClient } from './planning';

@Injectable({ providedIn: 'root' })
export class PlanningService {
  private readonly auth = inject(AuthService);
  readonly client = new PlanningClient(this.auth.session);
}
