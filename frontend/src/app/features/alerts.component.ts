import { Component, ElementRef, HostListener, inject, signal, type OnInit, type OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { PlanningService } from '../core/planning.service';
import { ApiFailure } from '../core/api-client';
import { alertLabel, deliverableAlerts, type BudgetAlert, type Preferences } from '../core/planning';
import { localAlerts } from '../core/local-alerts';

@Component({
  selector: 'app-alerts',
  imports: [FormsModule],
  styleUrl: './planning.component.css',
  template: `<section class="planning" [attr.aria-busy]="loading() || saving()">
    <h2>Alertas y preferencias</h2>
    @if (error()) { <div class="error" role="alert" tabindex="-1">{{ error() }}</div> }
    @if (message()) { <p role="status">{{ message() }}</p> }
    @if (loading()) { <p role="status">Consultando preferencias y alertas…</p> }
    @if (preferences()) {
      <form class="card" (ngSubmit)="savePreference()">
        <h3>Notificaciones de presupuesto</h3>
        <label for="notification-enabled"><input id="notification-enabled" name="notifications" type="checkbox" [(ngModel)]="enabled" [disabled]="saving() || loading()" /> Permitir avisos de presupuesto</label>
        <p class="hint">Esta preferencia no concede permiso a Android. El historial se conserva aunque desactives los avisos.</p>
        <button type="submit" [disabled]="saving() || loading()">Guardar preferencia</button>
        @if (nativeAlerts) {
          <p>Permiso Android: {{ permission() ? 'concedido' : 'no concedido o canal desactivado' }}.</p>
          <button type="button" (click)="requestPermission()" [disabled]="saving() || loading() || !preferences()?.notification_enabled">Solicitar permiso a Android</button>
          <button type="button" (click)="showLocal()" [disabled]="saving() || loading() || !preferences()?.notification_enabled || !permission()">Consultar y avisar de las 30 alertas más recientes</button>
          <p class="hint">Solo al pulsar el botón, con conexión y sesión activa. Sin revisión automática en segundo plano. Cada evento se avisa una vez por instalación; las alertas resueltas o leídas no se entregan.</p>
        } @else { <p class="hint">Los avisos del sistema solo están disponibles en Android.</p> }
        <p>La IA se configura por separado y exige consentimiento por consulta. Cambiar preferencias no activa proveedores ni envía datos automáticamente.</p>
      </form>
    }
    <div class="actions"><h3>Historial de alertas</h3><button type="button" (click)="load()" [disabled]="loading() || saving()">Actualizar / reintentar</button></div>
    @for (row of alerts(); track row.id) {
      <article class="card"><h3>{{ label(row.event_type) }}</h3><p>Periodo: {{ row.period }} · {{ row.resolved_at ? 'Resuelta por corrección' : 'Activa' }}</p>
        <p>{{ row.read_at ? 'Leída' : 'Sin leer' }}</p>
        @if (!row.read_at) { <button type="button" (click)="markRead(row)" [disabled]="saving() || loading()">Marcar como leída</button> }
      </article>
    } @empty { @if (!loading() && !error()) { <p>No tienes alertas registradas.</p> } }
    @if (next()) { <button type="button" (click)="load(true)" [disabled]="saving() || loading()">Cargar más alertas</button> }
  </section>`,
  styles: [`input[type="checkbox"] { width: 24px; min-height: 24px; margin-right: 8px; } label { display: flex; align-items: center; min-height: 48px; }`],
})
export class AlertsComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly planning = inject(PlanningService);
  private readonly router = inject(Router);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private generation = 0;
  private destroyed = false;
  readonly alerts = signal<BudgetAlert[]>([]);
  readonly preferences = signal<Preferences | undefined>(undefined);
  readonly next = signal<string | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly label = alertLabel;
  readonly nativeAlerts = localAlerts.available();
  readonly permission = signal(false);
  enabled = false;
  ngOnInit(): void { void this.load(); }
  ngOnDestroy(): void { this.destroyed = true; this.clear(); }
  @HostListener('window:fincontrol:background')
  clear(): void {
    this.generation++; this.alerts.set([]); this.preferences.set(undefined); this.next.set(null);
    this.enabled = false; this.loading.set(false); this.saving.set(false); this.error.set(''); this.message.set('');
    this.permission.set(false); void localAlerts.pause().catch(() => {});
  }
  @HostListener('window:fincontrol:foreground')
  foreground(): void { if (!this.destroyed) void this.load(); }
  async load(more = false): Promise<void> {
    if (this.loading() || this.saving() || this.destroyed) return;
    const generation = ++this.generation;
    this.loading.set(true); this.error.set('');
    if (!more) { this.alerts.set([]); this.next.set(null); this.preferences.set(undefined); }
    try {
      const [preferences, page, granted] = await Promise.all([this.planning.client.preferences(),
        this.planning.client.alerts(more ? this.next() ?? undefined : undefined), localAlerts.permission()]);
      if (generation !== this.generation || this.destroyed) return;
      this.preferences.set(preferences); this.enabled = preferences.notification_enabled;
      this.permission.set(granted);
      this.alerts.set([...new Map([...(more ? this.alerts() : []), ...page.data].map(row => [row.id, row])).values()]); this.next.set(page.next);
    } catch (error) { if (generation === this.generation && !this.destroyed) await this.fail(error); }
    finally { if (generation === this.generation) this.loading.set(false); }
  }
  async savePreference(): Promise<void> {
    if (this.saving() || this.loading()) return;
    const generation = this.generation;
    this.saving.set(true); this.error.set(''); this.message.set('');
    try {
      const result = await this.planning.client.setNotifications(this.enabled);
      if (generation !== this.generation || this.destroyed) return;
      this.preferences.set(result); this.enabled = result.notification_enabled; this.message.set('Preferencia confirmada por la API.');
      if (!result.notification_enabled) await localAlerts.clear();
    } catch (error) { if (generation === this.generation && !this.destroyed) await this.fail(error); }
    finally { if (generation === this.generation) this.saving.set(false); }
  }
  async markRead(row: BudgetAlert): Promise<void> {
    if (this.saving() || this.loading()) return;
    const generation = this.generation;
    this.saving.set(true); this.error.set('');
    try {
      await this.planning.client.markRead(row.id);
      if (generation !== this.generation || this.destroyed) return;
      this.saving.set(false); await this.load();
    } catch (error) { if (generation === this.generation && !this.destroyed) await this.fail(error); }
    finally { if (generation === this.generation) this.saving.set(false); }
  }
  async requestPermission(): Promise<void> {
    if (this.saving() || this.loading() || !this.preferences()?.notification_enabled) return;
    const generation = this.generation;
    this.saving.set(true); this.error.set('');
    try {
      const granted = await localAlerts.request();
      if (generation !== this.generation || this.destroyed) return;
      this.permission.set(granted);
      this.message.set(granted ? 'Permiso concedido. No se ha enviado ningún aviso automáticamente.' : 'Permiso no concedido. Puedes seguir registrando movimientos y consultar el historial.');
    } catch (error) { if (generation === this.generation && !this.destroyed) await this.fail(error); }
    finally { if (generation === this.generation) this.saving.set(false); }
  }
  async showLocal(): Promise<void> {
    if (this.saving() || this.loading() || !this.permission()) return;
    const generation = this.generation;
    this.saving.set(true); this.error.set('');
    let shown = 0;
    try {
      // Volver a consultar preferencia/eventos, no confiar en un borrador de la UI.
      const preferences = await this.planning.client.preferences();
      const page = await this.planning.client.alerts();
      if (generation !== this.generation || this.destroyed || !this.auth.session.active) return;
      this.preferences.set(preferences); this.enabled = preferences.notification_enabled;
      if (!preferences.notification_enabled) { await localAlerts.clear(); this.message.set('Los avisos están desactivados en tu preferencia.'); return; }
      this.alerts.set(page.data); this.next.set(page.next);
      await localAlerts.enable(true);
      for (const row of deliverableAlerts(page.data, preferences.notification_enabled)) {
        if (generation !== this.generation || this.destroyed || !this.auth.session.active) { await localAlerts.clear(); return; }
        if (await localAlerts.show(row.id)) shown++;
      }
      if (generation === this.generation && !this.destroyed) this.message.set(`${shown} avisos nuevos mostrados. Los ya entregados no se repiten.`);
    } catch (error) { if (generation === this.generation && !this.destroyed) await this.fail(error); }
    finally { if (generation === this.generation) this.saving.set(false); }
  }
  private async fail(error: unknown): Promise<void> {
    if (!this.auth.session.active || error instanceof ApiFailure && error.status === 401) {
      await localAlerts.clear().catch(() => {});
      this.clear(); this.auth.signedIn.set(false); await this.router.navigateByUrl('/acceso', { replaceUrl: true }); return;
    }
    this.error.set('No pudimos confirmar el estado. Comprueba la conexión y pulsa Actualizar antes de volver a cambiar una preferencia.');
    requestAnimationFrame(() => { if (!this.destroyed) this.element.nativeElement.querySelector<HTMLElement>('.error')?.focus(); });
  }
}
