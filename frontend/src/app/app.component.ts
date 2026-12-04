import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { AppStateService } from './core/app-state.service';
import { NavigationEnd, Router } from '@angular/router';
import { setStatusBarBackground } from './core/system-bars';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IonApp, IonRouterOutlet],
  template: `<ion-app>
    <ion-router-outlet [hidden]="state.obscured()" [attr.inert]="state.obscured() ? '' : null" />
    @if (state.obscured()) {
      <section class="privacy-screen" aria-live="polite" [attr.aria-busy]="state.checking()">
        <h1>FinControl</h1>
        @if (state.connectionError()) {
          <p>No pudimos comprobar tu sesión. La computadora y la API deben estar encendidas.</p>
          <button type="button" (click)="state.revalidate()" [disabled]="state.checking()">Reintentar conexión</button>
        } @else { <p>{{ state.checking() ? 'Comprobando tu sesión…' : 'Tu información está oculta.' }}</p> }
      </section>
    }
    </ion-app>`,
})
export class AppComponent {
  readonly state = inject(AppStateService);
  constructor() {
    this.state.start();
    inject(Router).events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        setStatusBarBackground(!this.state.obscured() && event.urlAfterRedirects.startsWith('/app'));
      }
    });
  }
}
