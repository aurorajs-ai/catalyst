/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing
 */
import type { Routes } from '@angular/router';
import { dataChangeDetailResolver, dataChangeListResolver } from './data-change/data-access';
import {
  httpCommunicationDetailResolver,
  httpCommunicationListResolver,
} from './http-communication/data-access';

export const auditingRoutes: Routes = [
  {
    path: 'data-change',
    loadComponent: () => import('./data-change/features/data-change-list.component'),
    resolve: { pagination: dataChangeListResolver },
  },
  {
    path: 'data-change/:id',
    loadComponent: () => import('./data-change/features/data-change-detail.component'),
    resolve: { item: dataChangeDetailResolver },
  },
  {
    path: 'http-communication',
    loadComponent: () => import('./http-communication/features/http-communication-list.component'),
    resolve: { pagination: httpCommunicationListResolver },
  },
  {
    path: 'http-communication/:id',
    loadComponent: () =>
      import('./http-communication/features/http-communication-detail.component'),
    resolve: { item: httpCommunicationDetailResolver },
  },
];
