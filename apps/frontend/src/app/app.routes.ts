import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/auth/auth').then((m) => m.AuthPageComponent),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./pages/reset-password/reset-password').then((m) => m.ResetPasswordComponent),
  },
  {
    path: 'o-auth',
    loadComponent: () =>
      import('./pages/oauth-callback/oauth-callback').then((m) => m.OAuthCallbackComponent),
  },
  {
    path: 'user-dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.DashboardComponent),
  },
  { path: '**', redirectTo: '' },
];
