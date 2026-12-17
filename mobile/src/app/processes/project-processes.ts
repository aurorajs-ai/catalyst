import { Provider } from '@angular/core';
import { Routes } from '@angular/router';
import { ProcessDescriptor, processGuard } from '@aurora/modules/processes';
import { ApolloItemResolutionApi } from './operator/item-resolution/data-access/apollo-item-resolution.api';
import { ItemResolutionApi } from './operator/item-resolution/data-access/item-resolution.api';
import {
  ITEM_RESOLUTION_PATH,
  itemResolutionProcess,
} from './operator/item-resolution/item-resolution.process';

/**
 * The one file that names the processes of this application: `app.config.ts` and `app.routes.ts`
 * read these three exports and never import a process. A project registers its own here.
 */

/** Feeds the menu and the guards. */
export const projectProcesses: readonly ProcessDescriptor[] = [itemResolutionProcess];

/** Mounted under the parent route that holds the session guard. */
export const projectRoutes: Routes = [
  {
    path: ITEM_RESOLUTION_PATH,
    canActivate: [processGuard(itemResolutionProcess)],
    loadChildren: () =>
      import('./operator/item-resolution/item-resolution.routes').then(
        (module) => module.itemResolutionRoutes,
      ),
  },
];

/** Binds the API port of each process to its adapter. */
export const projectProviders: Provider[] = [
  { provide: ItemResolutionApi, useClass: ApolloItemResolutionApi },
];
