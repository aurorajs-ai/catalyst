import { Routes } from '@angular/router';
import { authenticatedGuard, signedOutGuard } from '@aurora/modules/authentication';

export const routes: Routes = [
  {
    path: 'auth/sign-in',
    loadComponent: () => import('./auth/sign-in/sign-in').then((module) => module.SignIn),
  },
  {
    path: 'auth/callback',
    loadComponent: () => import('./auth/callback/callback').then((module) => module.AuthCallback),
  },
  // Where the system browser lands after the server ended its session, in a desktop browser
  { path: 'auth/signed-out', canActivate: [signedOutGuard], children: [] },
  {
    path: '',
    canActivate: [authenticatedGuard],
    loadComponent: () => import('./home/home').then((module) => module.Home),
  },
];
