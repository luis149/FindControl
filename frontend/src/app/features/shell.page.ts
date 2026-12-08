import { Component, HostListener, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonToolbar, Platform } from '@ionic/angular';
import type { Subscription } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ApiFailure } from '../core/api-client';
import type { Profile } from '../core/session';
import { BrandComponent } from '../shared/brand.component';
import { UiIconComponent } from '../shared/ui-icon.component';
import { MascotComponent } from '../shared/mascot.component';
import { MovementsComponent } from './movements.component';
import { PlanningComponent } from './planning.component';
import { ReportingComponent } from './reporting.component';
import { ReceiptReviewComponent } from './receipt-review.component';
import { AssistantComponent } from './assistant.component';

@Component({
  selector: 'app-shell',
  imports: [IonContent, IonHeader, IonToolbar, BrandComponent, UiIconComponent, MascotComponent, MovementsComponent, PlanningComponent, ReportingComponent, ReceiptReviewComponent, AssistantComponent],
  template: `<ion-header><ion-toolbar>
      @if (selected() === 'Inicio') {
        <div class="dashboard-header"><app-brand /><div class="header-actions">
          <button type="button" class="icon-button" aria-label="Mi perfil" (click)="select('Perfil')"><app-ui-icon name="profile" /></button>
        </div></div>
      }
      @else { <div class="compact-header"><h1 id="section-title" tabindex="-1">{{ selected() === 'Asistente IA' ? 'MichiConsulta' : selected() }}</h1><span>FinControl</span></div> }
    </ion-toolbar></ion-header>
    <ion-content><main class="workspace">
      @if (selected() === 'Inicio') { <h1 class="visually-hidden" id="section-title" tabindex="-1">{{ selected() }}</h1> }
      @if (selected() === 'Perfil') {
        <section class="card profile-card" [attr.aria-busy]="loading()">
          <span class="feature-icon" aria-hidden="true"><app-ui-icon name="profile" /></span>
          <h2>Mi perfil</h2>
          @if (loading()) { <p role="status">Cargando tus datos…</p> }
          @if (profile(); as user) { <h3>{{ user.name }}</h3><p>{{ user.email }}</p><p>Zona horaria: {{ user.timezone }}</p><p>Moneda: USD</p> }
          <p role="status">{{ message() }}</p>
          <button type="button" (click)="loadProfile()" [disabled]="loading()">Actualizar perfil</button>
          <button type="button" class="profile-link" (click)="select('Reportes')"><app-ui-icon name="chart" />Consultar reportes<app-ui-icon name="arrow" /></button>
          <button type="button" class="profile-link" (click)="select('Facturas')"><app-ui-icon name="budget" />Revisar factura de ejemplo<app-ui-icon name="arrow" /></button>
          <button type="button" class="profile-link" (click)="select('Asistente IA')"><app-mascot [compact]="true" />Pregúntale a Michi<app-ui-icon name="arrow" /></button>
          <button type="button" class="danger" (click)="logout()" [disabled]="leaving()">Cerrar sesión</button>
        </section>
      } @else if (selected() === 'Movimientos') {
        <app-movements />
      } @else if (selected() === 'Presupuestos') {
        <app-planning section="budgets" />
      } @else if (selected() === 'Metas') {
        <app-planning section="goals" />
      } @else if (selected() === 'Reportes') {
        <app-reporting section="summary" (navigate)="select($event)" />
      } @else if (selected() === 'Facturas') {
        <app-receipt-review (navigate)="select($event)" />
      } @else if (selected() === 'Asistente IA') {
        <app-assistant />
      } @else {
        <app-reporting section="dashboard" (navigate)="select($event)" />
      }
    </main></ion-content>
    <nav class="tabs" aria-label="Navegación principal">
      @for (tab of tabs; track tab.label) {
        <button type="button" (click)="select(tab.label)" [attr.aria-current]="selected() === tab.label || (selected() === 'Reportes' || selected() === 'Facturas' || selected() === 'Asistente IA') && tab.label === 'Perfil' ? 'page' : null">
          <span aria-hidden="true"><app-ui-icon [name]="tab.icon" /></span>{{ tab.label }}
        </button>
      }
    </nav>`,
})
export class ShellPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly platform = inject(Platform);
  private back?: Subscription;
  readonly tabs = [
    { label: 'Inicio', icon: 'home' }, { label: 'Movimientos', icon: 'movements' },
    { label: 'Presupuestos', icon: 'budget' }, { label: 'Metas', icon: 'goal' }, { label: 'Perfil', icon: 'profile' },
  ];
  readonly selected = signal('Inicio');
  readonly profile = signal<Profile | undefined>(undefined);
  readonly loading = signal(false);
  readonly leaving = signal(false);
  readonly message = signal('');
  private generation = 0;
  ionViewWillEnter(): void {
    if (!this.auth.session.active) void this.router.navigateByUrl('/acceso', { replaceUrl: true });
    this.back?.unsubscribe();
    this.back = this.platform.backButton.subscribeWithPriority(10, next => {
      if (this.leaving()) return;
      if (this.selected() === 'Reportes' || this.selected() === 'Facturas' || this.selected() === 'Asistente IA') this.select('Perfil');
      else if (this.selected() !== 'Inicio') this.select('Inicio'); else next();
    });
  }
  @HostListener('window:fincontrol:background')
  clearPrivateView(): void { this.generation++; this.profile.set(undefined); }
  ionViewWillLeave(): void { this.back?.unsubscribe(); this.clearPrivateView(); this.selected.set('Inicio'); }
  select(label: string): void {
    this.selected.set(label);
    requestAnimationFrame(() => document.getElementById('section-title')?.focus());
    if (label === 'Perfil') void this.loadProfile();
  }
  async loadProfile(): Promise<void> {
    if (this.loading() || this.leaving()) return;
    const generation = this.generation;
    this.loading.set(true); this.message.set(''); this.profile.set(undefined);
    try {
      const profile = await this.auth.session.profile();
      if (generation === this.generation) this.profile.set(profile);
    } catch (error) {
      if (generation !== this.generation) return;
      if (!this.auth.session.active || error instanceof ApiFailure && error.status === 401) {
        this.auth.signedIn.set(false);
        await this.router.navigateByUrl('/acceso', { replaceUrl: true });
      } else this.message.set('No pudimos cargar tu perfil. Comprueba la conexión con la API y vuelve a intentarlo.');
    } finally { this.loading.set(false); }
  }
  async logout(): Promise<void> {
    if (this.leaving()) return;
    this.leaving.set(true); this.generation++; this.profile.set(undefined);
    try {
      const revoked = await this.auth.logout();
      await this.router.navigateByUrl('/acceso', { replaceUrl: true });
      if (!revoked) window.alert('Saliste de este dispositivo. No se pudo confirmar la revocación en el servidor; la sesión remota puede seguir activa hasta su expiración.');
    } catch {
      await this.router.navigateByUrl('/acceso', { replaceUrl: true });
      window.alert('Se quitó el acceso en memoria, pero no pudimos confirmar el borrado seguro del dispositivo. No asumas que el cierre quedó completado.');
    } finally { this.leaving.set(false); }
  }
}
