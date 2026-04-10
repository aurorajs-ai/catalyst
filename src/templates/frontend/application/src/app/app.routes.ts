import { Routes } from '@angular/router';
import { authenticationCodeCallbackGuard } from '@aurora';

export const routes: Routes = [
  // This route is used as the callback URL for the authentication code flow.
  // It should not be protected by the authentication guard, as it needs to be
  // accessible without authentication to handle the callback from the authentication provider.
  {
    path: 'callback',
    canActivate: [authenticationCodeCallbackGuard],
    children: [],
  },

  { path: '', redirectTo: 'dashboard', pathMatch: 'full' as const },
  {
    path: 'auth',
    loadChildren: () => import('./domains/auth/routes'),
  },
  {
    path: '',
    loadChildren: () => import('./domains/admin/routes'),
  },
];
