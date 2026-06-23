/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration
 */
import type { Routes } from '@angular/router';
import {
  sapEventLogDetailResolver,
  sapEventLogListResolver,
  sapEventLogNewResolver,
} from './sap-event-log/data-access/sap-event-log.resolvers';
import {
  sapSyncErrorDetailResolver,
  sapSyncErrorListResolver,
  sapSyncErrorNewResolver,
} from './sap-sync-error/data-access/sap-sync-error.resolvers';
import {
  sapSyncStateDetailResolver,
  sapSyncStateListResolver,
  sapSyncStateNewResolver,
} from './sap-sync-state/data-access/sap-sync-state.resolvers';

export const sapIntegrationRoutes: Routes = [
  {
    path: 'sap-event-log',
    loadComponent: () => import('./sap-event-log/features/sap-event-log-list.component'),
    resolve: { pagination: sapEventLogListResolver },
  },
  {
    path: 'sap-event-log/new',
    loadComponent: () => import('./sap-event-log/features/sap-event-log-detail.component'),
    data: { mode: 'new' },
    resolve: { init: sapEventLogNewResolver },
  },
  {
    path: 'sap-event-log/edit/:id',
    loadComponent: () => import('./sap-event-log/features/sap-event-log-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: sapEventLogDetailResolver },
  },
  {
    path: 'sap-sync-state',
    loadComponent: () => import('./sap-sync-state/features/sap-sync-state-list.component'),
    resolve: { pagination: sapSyncStateListResolver },
  },
  {
    path: 'sap-sync-state/new',
    loadComponent: () => import('./sap-sync-state/features/sap-sync-state-detail.component'),
    data: { mode: 'new' },
    resolve: { init: sapSyncStateNewResolver },
  },
  {
    path: 'sap-sync-state/edit/:id',
    loadComponent: () => import('./sap-sync-state/features/sap-sync-state-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: sapSyncStateDetailResolver },
  },
  {
    path: 'sap-sync-error',
    loadComponent: () => import('./sap-sync-error/features/sap-sync-error-list.component'),
    resolve: { pagination: sapSyncErrorListResolver },
  },
  {
    path: 'sap-sync-error/new',
    loadComponent: () => import('./sap-sync-error/features/sap-sync-error-detail.component'),
    data: { mode: 'new' },
    resolve: { init: sapSyncErrorNewResolver },
  },
  {
    path: 'sap-sync-error/edit/:id',
    loadComponent: () => import('./sap-sync-error/features/sap-sync-error-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: sapSyncErrorDetailResolver },
  },
];
