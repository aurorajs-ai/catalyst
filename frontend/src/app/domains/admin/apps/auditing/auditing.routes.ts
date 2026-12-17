/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing
 */
import type { Routes } from '@angular/router';
import { dataChangeDetailResolver, dataChangeListResolver } from './data-change/data-access';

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
];
