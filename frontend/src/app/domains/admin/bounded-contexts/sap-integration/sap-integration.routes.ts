/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration
 */
import type { Routes } from '@angular/router';
import {
  sapEventLogDetailResolver,
  sapEventLogListResolver,
} from './sap-event-log/data-access/sap-event-log.resolvers';
import {
  sapSyncErrorDetailResolver,
  sapSyncErrorListResolver,
} from './sap-sync-error/data-access/sap-sync-error.resolvers';
import {
  sapSyncStateDetailResolver,
  sapSyncStateListResolver,
} from './sap-sync-state/data-access/sap-sync-state.resolvers';

// #region AI customizations
export const sapIntegrationRoutes: Routes = [
  {
    path: 'sap-event-log',
    loadComponent: () => import('./sap-event-log/features/sap-event-log-list.component'),
    resolve: { pagination: sapEventLogListResolver },
  },
  {
    path: 'sap-event-log/view/:id',
    loadComponent: () => import('./sap-event-log/features/sap-event-log-detail.component'),
    resolve: { item: sapEventLogDetailResolver },
  },
  {
    path: 'sap-sync-state',
    loadComponent: () => import('./sap-sync-state/features/sap-sync-state-list.component'),
    resolve: { pagination: sapSyncStateListResolver },
  },
  {
    path: 'sap-sync-state/view/:id',
    loadComponent: () => import('./sap-sync-state/features/sap-sync-state-detail.component'),
    resolve: { item: sapSyncStateDetailResolver },
  },
  {
    path: 'sap-sync-error',
    loadComponent: () => import('./sap-sync-error/features/sap-sync-error-list.component'),
    resolve: { pagination: sapSyncErrorListResolver },
  },
  {
    path: 'sap-sync-error/view/:id',
    loadComponent: () => import('./sap-sync-error/features/sap-sync-error-detail.component'),
    resolve: { item: sapSyncErrorDetailResolver },
  },
];
// #endregion
