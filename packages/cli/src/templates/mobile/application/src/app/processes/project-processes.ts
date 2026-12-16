import { Provider } from '@angular/core';
import { Routes } from '@angular/router';
import { ProcessDescriptor } from '@aurora/modules/processes';

/**
 * The one file that names the processes of this application: `app.config.ts` and `app.routes.ts`
 * read these three exports and never import a process. To register one, add its descriptor, its
 * route under the session guard (`canActivate: [processGuard(descriptor)]`) and the binding of its
 * API port to its adapter.
 */

/** Feeds the menu and the guards. */
export const projectProcesses: readonly ProcessDescriptor[] = [];

/** Mounted under the parent route that holds the session guard. */
export const projectRoutes: Routes = [];

/** Binds the API port of each process to its adapter. */
export const projectProviders: Provider[] = [];
