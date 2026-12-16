import { Routes } from '@angular/router';
import { authenticatedGuard, signedOutGuard } from '@aurora/modules/authentication';
import { landingGuard, processGuard } from '@aurora/modules/processes';
import {
  ITEM_RESOLUTION_PATH,
  itemResolutionProcess,
} from './processes/operator/item-resolution/item-resolution.process';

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
    // The session is checked once, by the parent: guards of one route run in parallel, and the
    // permissions of the children must not be asked for before the session is known to exist
    path: '',
    canActivate: [authenticatedGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [landingGuard],
        loadComponent: () => import('./launcher/launcher').then((module) => module.Launcher),
      },
      {
        path: ITEM_RESOLUTION_PATH,
        canActivate: [processGuard(itemResolutionProcess)],
        loadChildren: () =>
          import('./processes/operator/item-resolution/item-resolution.routes').then(
            (module) => module.itemResolutionRoutes,
          ),
      },
    ],
  },
];
