import { Component, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonContent, Platform } from '@ionic/angular';
import type { Subscription } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ApiFailure } from '../core/api-client';
import { BrandComponent } from '../shared/brand.component';

type Mode = 'login' | 'register' | 'recovery';
@Component({
  selector: 'app-access',
  imports: [FormsModule, RouterLink, IonContent, BrandComponent],
  template: `<ion-content><main class="access">
    <app-brand />
    <section class="card" [attr.aria-busy]="busy()">
      <p class="eyebrow">BIENVENIDO A FINCONTROL</p>
      <h1 tabindex="-1" id="access-title">{{ mode() === 'login' ? 'Tu tranquilidad empieza aquí' : mode() === 'register' ? 'Crea tu cuenta' : 'Recupera tu acceso' }}</h1>
      <p>Organiza tu dinero, un paso a la vez.</p>
      <form (ngSubmit)="submit()">
        @if (mode() === 'register') {
          <label for="name">Nombre</label><input id="name" name="name" autocomplete="name" maxlength="120" required [(ngModel)]="name" [disabled]="busy()">
        }
        <label for="email">Correo electrónico</label>
        <input id="email" name="email" type="email" autocomplete="email" autocapitalize="none" maxlength="254" required [(ngModel)]="email" [disabled]="busy()">
        @if (mode() !== 'recovery') {
          <label for="password">Contraseña</label>
          <input id="password" name="password" type="password" [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" [attr.minlength]="mode() === 'register' ? 15 : null" maxlength="256" required [(ngModel)]="password" [disabled]="busy()">
          @if (mode() === 'register') { <p class="hint">Usa entre 15 y 128 caracteres. No se recorta tu contraseña.</p> }
        }
        <p id="access-feedback" role="status" aria-live="polite">{{ message() }}</p>
        <button class="primary" type="submit" [disabled]="busy()">{{ busy() ? 'Espera un momento…' : mode() === 'login' ? 'Iniciar sesión' : mode() === 'register' ? 'Crear cuenta' : 'Solicitar recuperación' }}</button>
      </form>
      <div class="access-links">
        @if (mode() === 'login') {
          <button type="button" (click)="change('recovery')" [disabled]="busy()">Olvidé mi contraseña</button>
          <button type="button" (click)="change('register')" [disabled]="busy()">Crear una cuenta</button>
        } @else {
          @if (mode() === 'recovery') { <a routerLink="/reset-password">Ya tengo un enlace de recuperación</a> }
          <button type="button" (click)="change('login')" [disabled]="busy()">Volver al inicio de sesión</button>
        }
      </div>
    </section>
    <p class="hint">Etapa de desarrollo: utiliza únicamente cuentas ficticias. La computadora y la API deben estar encendidas.</p>
    <p class="hint">En Android, la sesión usa almacenamiento cifrado respaldado por Keystore. En navegador es temporal. Recuperación local desactivada por defecto.</p>
  </main></ion-content>`,
})
export class AccessPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly platform = inject(Platform);
  private back?: Subscription;
  readonly mode = signal<Mode>('login');
  readonly busy = signal(false);
  readonly message = signal(this.auth.startupMessage());
  email = '';
  password = '';
  name = '';
  ionViewWillEnter(): void {
    if (this.auth.session.active) void this.router.navigateByUrl('/app', { replaceUrl: true });
    this.back?.unsubscribe();
    this.back = this.platform.backButton.subscribeWithPriority(10, next => {
      if (this.busy()) return;
      if (this.mode() !== 'login') this.change('login'); else next();
    });
  }
  change(mode: Mode): void {
    this.mode.set(mode); this.message.set(''); this.password = ''; this.name = '';
    requestAnimationFrame(() => document.getElementById('access-title')?.focus());
  }
  @HostListener('window:fincontrol:background')
  clearSensitiveFields(): void { this.password = ''; this.email = ''; this.name = ''; }
  ionViewWillLeave(): void { this.back?.unsubscribe(); this.clearSensitiveFields(); }
  async submit(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true); this.message.set('');
    try {
      if (this.mode() === 'login') {
        await this.auth.login(this.email, this.password);
        this.password = '';
        await this.router.navigateByUrl('/app', { replaceUrl: true });
      } else if (this.mode() === 'register') {
        await this.auth.api.request('/auth/register', 'POST', { email: this.email.trim().toLowerCase(), password: this.password, name: this.name.trim() });
        this.message.set('Solicitud aceptada. Puedes intentar iniciar sesión; este mensaje no confirma si la cuenta ya existía.');
      } else {
        await this.auth.api.request('/auth/password-reset/request', 'POST', { email: this.email.trim().toLowerCase() });
        this.message.set('Si corresponde, se procesará la solicitud. La aceptación no garantiza la entrega del correo.');
      }
    } catch (error) {
      const status = error instanceof ApiFailure ? error.status : 500;
      this.message.set(this.auth.storageError(error) ? 'No pudimos guardar la sesión de forma segura. No se habilitó el acceso; intenta nuevamente.'
        : status === 0 ? 'No hay conexión con la API. Comprueba la computadora, la conexión y HTTPS.'
        : status === 401 ? 'No fue posible iniciar sesión con estas credenciales.'
        : status === 429 ? 'Demasiados intentos. Espera antes de volver a intentarlo.'
        : status === 503 && this.mode() === 'recovery' ? 'La recuperación no está disponible en este entorno.'
        : status === 400 || status === 422 ? 'Revisa los campos. Para registrarte usa una contraseña de 15 a 128 caracteres.'
        : 'No pudimos completar la solicitud. No se reintentó automáticamente.');
    } finally { this.password = ''; this.busy.set(false); }
  }
}
