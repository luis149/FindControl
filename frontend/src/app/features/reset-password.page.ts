import { Component, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonContent, Platform } from '@ionic/angular';
import type { Subscription } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ApiFailure } from '../core/api-client';
import { confirmRecovery } from '../core/password-recovery';
import { BrandComponent } from '../shared/brand.component';

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule, RouterLink, IonContent, BrandComponent],
  template: `<ion-content><main class="access"><app-brand />
    <section class="card" [attr.aria-busy]="busy()">
      <h1 tabindex="-1" id="reset-title">Elige una contraseña nueva</h1>
      <p>Usa el enlace entregado por el entorno local de pruebas. Caduca a los 15 minutos y solo puede usarse una vez.</p>
      @if (!completed()) {
        <form (ngSubmit)="submit()">
          <label for="reset-link">Enlace de recuperación</label>
          <input id="reset-link" name="link" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="2048" required [(ngModel)]="link" [disabled]="busy()">
          <label for="new-password">Contraseña nueva</label>
          <input id="new-password" name="password" type="password" autocomplete="new-password" maxlength="256" required [(ngModel)]="password" [disabled]="busy()">
          <label for="confirm-password">Repite la contraseña</label>
          <input id="confirm-password" name="confirmation" type="password" autocomplete="new-password" maxlength="256" required [(ngModel)]="confirmation" [disabled]="busy()">
          <p class="hint">Entre 15 y 128 caracteres. Se cerrarán todas las sesiones de la cuenta.</p>
          <button class="primary" type="submit" [disabled]="busy()">{{ busy() ? 'Procesando…' : 'Cambiar contraseña y cerrar sesiones' }}</button>
        </form>
      }
      <p role="status" aria-live="polite">{{ message() }}</p>
      <a routerLink="/acceso">Volver al acceso</a>
    </section>
    <p class="hint">No compartas el enlace ni la contraseña por chat. El correo externo y la apertura automática de enlaces Android no están habilitados.</p>
    </main></ion-content>`,
})
export class ResetPasswordPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly platform = inject(Platform);
  private back?: Subscription;
  readonly busy = signal(false);
  readonly completed = signal(false);
  readonly message = signal('');
  link = '';
  password = '';
  confirmation = '';
  private generation = 0;
  ionViewWillEnter(): void {
    this.back?.unsubscribe();
    this.back = this.platform.backButton.subscribeWithPriority(10, () => {
      if (!this.busy()) void this.router.navigateByUrl('/acceso', { replaceUrl: true });
    });
    requestAnimationFrame(() => document.getElementById('reset-title')?.focus());
  }
  @HostListener('window:fincontrol:background')
  clearOnBackground(): void { this.clearFields(); }
  ionViewWillLeave(): void { this.back?.unsubscribe(); this.generation++; this.clearFields(); }
  private clearFields(): void { this.link = ''; this.password = ''; this.confirmation = ''; }
  async submit(): Promise<void> {
    if (this.busy() || this.completed()) return;
    this.busy.set(true); this.message.set('');
    const generation = this.generation;
    try {
      await confirmRecovery(this.auth.api, this.link, this.password, this.confirmation);
      // Backend ya revocó todas las sesiones. Borrar también la persistencia propia.
      this.auth.signedIn.set(false);
      await this.auth.session.clearDurably();
      if (generation === this.generation) {
        this.completed.set(true);
        this.message.set('Contraseña cambiada. Inicia sesión con la nueva contraseña; no se inició sesión automáticamente.');
      }
    } catch (error) {
      if (generation !== this.generation) return;
      const status = error instanceof ApiFailure ? error.status : 500;
      this.message.set(this.auth.storageError(error) ? 'El servidor confirmó el cambio, pero no se pudo confirmar el borrado seguro local. No asumas que el cierre local terminó correctamente.'
        : status === 503 ? 'La recuperación no está disponible en este entorno.'
        : status === 422 || status === 400 ? 'Revisa el enlace, su vigencia y las contraseñas. Un enlace usado o vencido no puede reutilizarse.'
        : status === 0 ? 'No pudimos confirmar el resultado por un error de conexión. No se reintentó: prueba iniciar sesión o solicita un enlace nuevo.'
        : status === 429 ? 'Demasiados intentos. Espera antes de volver a intentarlo.'
        : 'No pudimos confirmar el cambio. No se reintentó automáticamente.');
    } finally {
      this.clearFields();
      this.busy.set(false);
    }
  }
}
