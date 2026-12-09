/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration
 */
import type { Routes } from '@angular/router';
import { sapEventLogDetailResolver, sapEventLogListResolver } from './sap-event-log/data-access';
import {
  sapPullRecordDetailResolver,
  sapPullRecordListResolver,
  sapPullRecordNewResolver,
} from './sap-pull-record/data-access';
import {
  sapPullSourceDetailResolver,
  sapPullSourceListResolver,
  sapPullSourceNewResolver,
} from './sap-pull-source/data-access';
import { sapSyncErrorDetailResolver, sapSyncErrorListResolver } from './sap-sync-error/data-access';
import { sapSyncStateListResolver } from './sap-sync-state/data-access';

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
    path: 'sap-sync-error',
    loadComponent: () => import('./sap-sync-error/features/sap-sync-error-list.component'),
    resolve: { pagination: sapSyncErrorListResolver },
  },
  {
    path: 'sap-sync-error/view/:id',
    loadComponent: () => import('./sap-sync-error/features/sap-sync-error-detail.component'),
    resolve: { item: sapSyncErrorDetailResolver },
  },
  {
    path: 'sap-pull-source',
    loadComponent: () => import('./sap-pull-source/features/sap-pull-source-list.component'),
    resolve: { pagination: sapPullSourceListResolver },
  },
  {
    path: 'sap-pull-source/new',
    loadComponent: () => import('./sap-pull-source/features/sap-pull-source-detail.component'),
    data: { mode: 'new' },
    resolve: { init: sapPullSourceNewResolver },
  },
  {
    path: 'sap-pull-source/edit/:id',
    loadComponent: () => import('./sap-pull-source/features/sap-pull-source-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: sapPullSourceDetailResolver },
  },
  {
    path: 'sap-pull-record',
    loadComponent: () => import('./sap-pull-record/features/sap-pull-record-list.component'),
    resolve: { pagination: sapPullRecordListResolver },
  },
  {
    path: 'sap-pull-record/new',
    loadComponent: () => import('./sap-pull-record/features/sap-pull-record-detail.component'),
    data: { mode: 'new' },
    resolve: { init: sapPullRecordNewResolver },
  },
  {
    path: 'sap-pull-record/edit/:id',
    loadComponent: () => import('./sap-pull-record/features/sap-pull-record-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: sapPullRecordDetailResolver },
  },
];
// #endregion
