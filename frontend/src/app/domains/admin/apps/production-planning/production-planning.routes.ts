/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 */
import type { Routes } from '@angular/router';
// #region AI customizations — hand-written screens (no aggregate YAML, not CLI-owned)
// Deep imports here are correct, not the HR-BARRELS-004 violation: neither
// `planner/` nor `production-dashboard/` has a `data-access/index.ts` (no
// aggregate YAML means no CLI-generated sub-barrel to import from).
import { plannerResolver } from './planner/data-access/planner.resolvers';
import { productionDashboardResolver } from './production-dashboard/data-access/production-dashboard.resolvers';
// #endregion
import { equipmentFormatListResolver } from './equipment-format/data-access';
import {
  equipmentDetailResolver,
  equipmentListResolver,
  equipmentNewResolver,
} from './equipment/data-access';
import { issueTypeListResolver } from './issue-type/data-access';
import { processListResolver } from './process/data-access';
import { productListResolver } from './product/data-access';
import { productionCenterListResolver } from './production-center/data-access';
import {
  productionOrderHeaderDetailResolver,
  productionOrderHeaderListResolver,
  productionOrderHeaderNewResolver,
} from './production-order-header/data-access';
import {
  productionOrderPositionEventDetailResolver,
  productionOrderPositionEventListResolver,
  productionOrderPositionEventNewResolver,
} from './production-order-position-event/data-access';
import { productionOrderPositionListResolver } from './production-order-position/data-access';
import { roomListResolver } from './room/data-access';

export const productionPlanningRoutes: Routes = [
  {
    path: 'production-center',
    loadComponent: () => import('./production-center/features/production-center-list.component'),
    resolve: { pagination: productionCenterListResolver },
  },
  {
    path: 'room',
    loadComponent: () => import('./room/features/room-list.component'),
    resolve: { pagination: roomListResolver },
  },
  {
    path: 'product',
    loadComponent: () => import('./product/features/product-list.component'),
    resolve: { pagination: productListResolver },
  },
  {
    path: 'process',
    loadComponent: () => import('./process/features/process-list.component'),
    resolve: { pagination: processListResolver },
  },
  {
    path: 'equipment-format',
    loadComponent: () => import('./equipment-format/features/equipment-format-list.component'),
    resolve: { pagination: equipmentFormatListResolver },
  },
  {
    path: 'production-order-position',
    loadComponent: () =>
      import('./production-order-position/features/production-order-position-list.component'),
    resolve: { pagination: productionOrderPositionListResolver },
  },
  {
    path: 'production-order-position-event',
    loadComponent: () =>
      import('./production-order-position-event/features/production-order-position-event-list.component'),
    resolve: { pagination: productionOrderPositionEventListResolver },
  },
  {
    path: 'production-order-position-event/new',
    loadComponent: () =>
      import('./production-order-position-event/features/production-order-position-event-detail.component'),
    data: { mode: 'new' },
    resolve: { init: productionOrderPositionEventNewResolver },
  },
  {
    path: 'production-order-position-event/edit/:id',
    loadComponent: () =>
      import('./production-order-position-event/features/production-order-position-event-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: productionOrderPositionEventDetailResolver },
  },
  {
    path: 'equipment',
    loadComponent: () => import('./equipment/features/equipment-list.component'),
    resolve: { pagination: equipmentListResolver },
  },
  {
    path: 'production-order-header',
    loadComponent: () =>
      import('./production-order-header/features/production-order-header-list.component'),
    resolve: { pagination: productionOrderHeaderListResolver },
  },
  {
    path: 'production-order-header/new',
    loadComponent: () =>
      import('./production-order-header/features/production-order-header-detail.component'),
    data: { mode: 'new' },
    resolve: { init: productionOrderHeaderNewResolver },
  },
  {
    path: 'production-order-header/edit/:id',
    loadComponent: () =>
      import('./production-order-header/features/production-order-header-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: productionOrderHeaderDetailResolver },
  },
  // #region AI customizations — hand-written screens (no aggregate YAML, not CLI-owned)
  {
    path: 'planner',
    loadComponent: () => import('./planner/features/planner.component'),
    resolve: { data: plannerResolver },
  },
  {
    path: 'production-dashboard',
    loadComponent: () => import('./production-dashboard/features/production-dashboard.component'),
    resolve: { data: productionDashboardResolver },
  },
  {
    path: 'issue-type',
    loadComponent: () => import('./issue-type/features/issue-type-list.component'),
    resolve: { pagination: issueTypeListResolver },
  },
  {
    path: 'equipment/new',
    loadComponent: () => import('./equipment/features/equipment-detail.component'),
    data: { mode: 'new' },
    resolve: { init: equipmentNewResolver },
  },
  {
    path: 'equipment/edit/:id',
    loadComponent: () => import('./equipment/features/equipment-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: equipmentDetailResolver },
  },
];
