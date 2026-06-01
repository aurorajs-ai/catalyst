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
  // Top-level, unguarded logout: revokes the session server-side, clears local credentials, and
  // redirects to the sign-in page. Reachable regardless of token state (the guard reserves this
  // exact `/sign-out` URL so it is never appended as a post-login redirect target).
  {
    path: 'sign-out',
    loadComponent: () => import('./domains/auth/sign-out/sign-out.component'),
  },
  {
    path: '',
    loadChildren: () => import('./domains/admin/routes'),
  },
];
