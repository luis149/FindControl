import { Injectable, inject, signal } from '@angular/core';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { setStatusBarBackground } from './system-bars';

@Injectable({ providedIn: 'root' })
export class AppStateService {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly obscured = signal(false);
  readonly checking = signal(false);
  readonly connectionError = signal(false);
  private epoch = 0;
  private started = false;
  private wasInactive = false;
  start(): void {
    if (this.started) return;
    this.started = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.background();
      else if (!Capacitor.isNativePlatform()) void this.foreground();
    });
    if (Capacitor.isNativePlatform()) {
      void App.addListener('pause', () => this.background()).catch(() => this.background());
      void App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) void this.foreground(); else this.background();
      }).catch(() => this.background());
    }
  }
  private background(): void {
    setStatusBarBackground(false);
    this.epoch++;
    this.wasInactive = true;
    this.obscured.set(true);
    this.checking.set(false);
    this.connectionError.set(false);
    // Sin datos en el evento; cada pantalla borra campos/perfil/borradores RAM.
    window.dispatchEvent(new Event('fincontrol:background'));
  }
  private async foreground(): Promise<void> {
    if (!this.wasInactive) return;
    this.wasInactive = false;
    await this.revalidate();
  }
  async revalidate(): Promise<void> {
    if (this.checking()) return;
    const epoch = this.epoch;
    this.connectionError.set(false);
    this.checking.set(true);
    try {
      if (!this.auth.signedIn()) {
        this.obscured.set(false);
        return;
      }
      if (!this.auth.session.active) {
        await this.auth.session.clearDurably();
        if (epoch !== this.epoch) return;
        this.auth.signedIn.set(false);
        await this.router.navigateByUrl('/acceso', { replaceUrl: true });
      } else {
        await this.auth.session.profile(); // Descarta perfil; verifica estado/refresh en API.
      }
      if (epoch === this.epoch) {
        this.obscured.set(false);
        window.dispatchEvent(new Event('fincontrol:foreground'));
      }
    } catch {
      if (epoch !== this.epoch) return;
      if (!this.auth.session.active) {
        this.auth.signedIn.set(false);
        await this.router.navigateByUrl('/acceso', { replaceUrl: true });
        if (epoch === this.epoch) this.obscured.set(false);
      } else this.connectionError.set(true); // No presentar datos cacheados como conexión válida.
    } finally {
      if (epoch === this.epoch) {
        this.checking.set(false);
        setStatusBarBackground(!this.obscured() && this.router.url.startsWith('/app'));
      }
    }
  }
}
