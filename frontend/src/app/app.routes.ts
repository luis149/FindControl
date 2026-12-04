import { inject } from '@angular/core';
import { Router, type CanActivateFn, type Routes } from '@angular/router';
import { AuthService } from './core/auth.service';

export const sessionGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.initialize();
  return auth.session.active || router.createUrlTree(['/acceso']);
};
export const routes: Routes = [
  { path: 'acceso', loadComponent: () => import('./features/access.page').then(m => m.AccessPage) },
  { path: 'reset-password', loadComponent: () => import('./features/reset-password.page').then(m => m.ResetPasswordPage) },
  { path: 'app', canActivate: [sessionGuard], loadComponent: () => import('./features/shell.page').then(m => m.ShellPage) },
  { path: '', pathMatch: 'full', redirectTo: 'acceso' },
  { path: '**', redirectTo: 'acceso' },
];
