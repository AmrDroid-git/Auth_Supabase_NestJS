import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/auth/auth').then((m) => m.AuthPageComponent),
  },
  {
    path: 'auth-settings',
    loadComponent: () =>
      import('./pages/auth-settings/auth-settings').then((m) => m.AuthSettingsComponent),
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./pages/verify-email/verify-email').then((m) => m.VerifyEmailComponent),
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
    children: [
      {
        path: 'profile',
        loadComponent: () =>
          import('./pages/dashboard/profile/user-profile').then((m) => m.UserProfileComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
