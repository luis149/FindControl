// Entry independiente de revisión. No se importa desde main.ts ni rutas normales.
import { Component, provideZoneChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { BrandComponent } from '../app/shared/brand.component';
import { ChoiceComponent } from '../app/shared/choice.component';
import { UiIconComponent } from '../app/shared/ui-icon.component';
import { ReportingComponent } from '../app/features/reporting.component';
import { AssistantComponent } from '../app/features/assistant.component';
import { AuthService } from '../app/core/auth.service';
import { ReportsService } from '../app/core/reports.service';
import { LedgerService } from '../app/core/ledger.service';
import type { Dashboard } from '../app/core/reports';

// Dobles RAM del servidor, no cuentas/sesiones reales. Se renderiza ReportingComponent real.
const syntheticDashboard: Dashboard = {
  period: { month: '2026-12', from: '2026-12-01', to: '2027-01-01', timezone: 'America/Guayaquil' },
  balance: { amount: '485.50', currency: 'USD', scope: 'all_time' },
  totals: { income: '850.00', expense: '364.50', net: '485.50', currency: 'USD' },
  expense_distribution: [
    { category_id: '11111111-1111-4111-8111-111111111111', name: 'Alimentación', amount: '156.74', percentage: '43.00' },
    { category_id: '22222222-2222-4222-8222-222222222222', name: 'Transporte', amount: '72.90', percentage: '20.00' },
    { category_id: '33333333-3333-4333-8333-333333333333', name: 'Educación', amount: '54.67', percentage: '15.00' },
    { category_id: '44444444-4444-4444-8444-444444444444', name: 'Otros', amount: '80.19', percentage: '22.00' },
  ],
  trend: [{ month: '2026-12', income: '850.00', expense: '364.50', net: '485.50', currency: 'USD' }],
  recent_transactions: [
    { id: '55555555-5555-4555-8555-555555555555', category_name: 'Compras', description: 'Compra de la semana',
      type: 'expense', amount: '32.50', occurred_at: '2026-12-08T13:00:00Z' },
  ],
};

@Component({
  selector: 'app-design-review',
  imports: [FormsModule, BrandComponent, ChoiceComponent, UiIconComponent, ReportingComponent, AssistantComponent],
  styleUrls: ['../app/features/reporting.component.css', '../app/features/movements.component.css'],
  styles: [`
    :host {display:block} .review-note {margin:0;padding:8px 16px;font-size:12px;color:var(--fc-accent);background:var(--fc-selected)}
    .review-brand {padding:18px}.tabs {position:sticky;bottom:0}.workspace {min-height:calc(100vh - 210px)}
    .review-header {display:flex;align-items:center;justify-content:space-between}
    .signup {max-width:480px;margin:auto}.signup .primary {margin-top:24px}
    .review-status {font-size:12px;color:var(--fc-muted)}
  `],
  template: `
    <div class="review-brand dashboard-header"><app-brand /><div class="header-actions">
      <button type="button" class="icon-button" aria-label="Avisos de ejemplo" (click)="screen.set('signup')"><app-ui-icon name="bell" /></button>
      <button type="button" class="icon-button" aria-label="Perfil de ejemplo" (click)="screen.set('signup')"><app-ui-icon name="profile" /></button>
    </div></div><p class="review-note">Revisión de diseño · datos ficticios · sin API financiera ni IA</p>
    <main class="workspace">
    @if (screen() === 'home') {
      <app-reporting (navigate)="screen.set($event === 'Movimientos' ? 'form' : $event === 'Perfil' ? 'signup' : $event === 'Asistente IA' ? 'assistant' : 'home')" />
    } @else if (screen() === 'assistant') {
      <app-assistant />
    } @else if (screen() === 'form') {
      <form class="card movement-editor" #movementForm="ngForm" (ngSubmit)="submits++">
        <div class="editor-kicker"><span class="feature-icon"><app-ui-icon name="plus" /></span><div><p class="eyebrow">TU DINERO, ORGANIZADO</p><h1>Nuevo movimiento</h1></div></div>
        <p class="hint">Ejemplo interactivo. No se guarda ni se envía información.</p>
        <fieldset [disabled]="blocked()">
          <label for="demo-type">Tipo de movimiento</label>
          <app-choice controlId="demo-type" label="Tipo de movimiento" name="type" [(ngModel)]="type" [options]="[{value:'expense',label:'Gasto'},{value:'income',label:'Ingreso'}]" />
          <label for="demo-amount">Monto en USD</label><input class="amount-input" id="demo-amount" name="amount" [(ngModel)]="amount" placeholder="0.00" inputmode="decimal" required>
          @if (showCategory()) {
            <label for="demo-category">Categoría</label>
            <app-choice controlId="demo-category" label="Categoría" name="category" [(ngModel)]="category" (ngModelChange)="changes++"
              [options]="options" required />
          }
          <label for="demo-description">Descripción (opcional)</label><input id="demo-description" name="description" [(ngModel)]="description" placeholder="¿En qué lo usaste?">
          <button class="primary" id="demo-save" type="submit" [disabled]="movementForm.invalid">Guardar movimiento de ejemplo</button>
        </fieldset>
        <p id="form-state" class="review-status">Selección: {{ category || 'ninguna' }} · cambios: {{ changes }} · envíos: {{ submits }}</p>
      </form>
    } @else {
      <section class="card signup"><p class="eyebrow">UN NUEVO COMIENZO</p><h1>Tu dinero.<br>Tu tranquilidad.</h1><p class="hint">Crea tu espacio y organiza tus finanzas a tu ritmo.</p>
        <form (ngSubmit)="submits++"><label for="demo-name">Tu nombre</label><input id="demo-name" placeholder="¿Cómo te llamas?" autocomplete="off">
        <label for="demo-email">Correo electrónico</label><input id="demo-email" type="email" placeholder="tucorreo@ejemplo.test" autocomplete="off">
        <label for="demo-password">Contraseña</label><input id="demo-password" type="password" placeholder="Una contraseña segura" autocomplete="off">
        <button class="primary" type="button">Crear cuenta · solo ejemplo</button></form><p class="hint">Ninguna cuenta se crea desde esta vista.</p>
      </section>
    }
    </main>
    <nav class="tabs" aria-label="Navegación de ejemplo">
      @for (tab of tabs; track tab.label) {
        <button type="button" (click)="screen.set(tab.screen)" [attr.aria-current]="(screen() === 'home' && tab.label === 'Inicio') || (screen() === 'form' && tab.label === 'Movimientos') || (screen() === 'signup' && tab.label === 'Perfil') ? 'page' : null"><span><app-ui-icon [name]="tab.icon" /></span>{{ tab.label }}</button>
      }
    </nav>`,
})
class ReviewPage {
  readonly screen = signal<'home' | 'form' | 'signup' | 'assistant'>('home');
  readonly blocked = signal(false);
  readonly showCategory = signal(true);
  readonly tabs = [
    { label: 'Inicio', icon: 'home', screen: 'home' as const },
    { label: 'Movimientos', icon: 'movements', screen: 'form' as const },
    { label: 'Presupuestos', icon: 'budget', screen: 'home' as const },
    { label: 'Metas', icon: 'goal', screen: 'home' as const },
    { label: 'Perfil', icon: 'profile', screen: 'signup' as const },
  ];
  readonly options = [
    { value: '', label: 'Selecciona una categoría' }, { value: 'shopping', label: 'Compras' },
    { value: 'transport', label: 'Transporte' }, { value: 'food', label: 'Alimentación' },
    { value: 'health', label: 'Salud' }, { value: 'education', label: 'Educación' },
    { value: 'blocked', label: 'Opción no disponible', disabled: true },
  ];
  type = 'expense'; amount = ''; category = ''; description = '';
  changes = 0; submits = 0;
}
declare global { interface Window { __designReview?: ReviewPage } }
void bootstrapApplication(ReviewPage, { providers: [
  provideZoneChangeDetection(), provideRouter([]),
  { provide: AuthService, useValue: { session: { active: true, version: 1,
    request: (path: string, method: string) => {
      if (method !== 'GET') return Promise.reject(Error('REVIEW_WRITES_FORBIDDEN'));
      if (path === '/assistant/status') return Promise.resolve({ data: { available: false, provider: 'gemini',
        reason: 'not_configured', daily_request_limit: 5, max_question_length: 400 } });
      if (path === '/me/preferences') return Promise.resolve({ data: { ai_consent: false } });
      return Promise.reject(Error('REVIEW_PATH_FORBIDDEN'));
    },
    profile: () => Promise.resolve({ id: '11111111-1111-4111-8111-111111111111', name: 'Alex',
      email: 'review-profile@example.test', timezone: 'America/Guayaquil', currency: 'USD' }) } } },
  { provide: ReportsService, useValue: { client: { dashboard: () => Promise.resolve(structuredClone(syntheticDashboard)) } } },
  { provide: LedgerService, useValue: { client: { categories: () => Promise.resolve([]) } } },
] })
  .then(app => { window.__designReview = app.components[0]?.instance as ReviewPage; });
