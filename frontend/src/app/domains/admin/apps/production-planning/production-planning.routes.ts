/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 */
import type { Routes } from '@angular/router';
// #region AI customizations — hand-written screens (no aggregate YAML, not CLI-owned)
import { plannerResolver } from './planner/data-access/planner.resolvers';
import { productionDashboardResolver } from './production-dashboard/data-access/production-dashboard.resolvers';
// #endregion
import {
  equipmentFormatDetailResolver,
  equipmentFormatListResolver,
  equipmentFormatNewResolver,
} from './equipment-format/data-access/equipment-format.resolvers';
import {
  equipmentDetailResolver,
  equipmentListResolver,
  equipmentNewResolver,
} from './equipment/data-access/equipment.resolvers';
import {
  issueTypeDetailResolver,
  issueTypeListResolver,
  issueTypeNewResolver,
} from './issue-type/data-access/issue-type.resolvers';
import {
  processDetailResolver,
  processListResolver,
  processNewResolver,
} from './process/data-access/process.resolvers';
import {
  productDetailResolver,
  productListResolver,
  productNewResolver,
} from './product/data-access/product.resolvers';
import {
  productionCenterDetailResolver,
  productionCenterListResolver,
  productionCenterNewResolver,
} from './production-center/data-access/production-center.resolvers';
import {
  productionOrderHeaderDetailResolver,
  productionOrderHeaderListResolver,
  productionOrderHeaderNewResolver,
} from './production-order-header/data-access/production-order-header.resolvers';
import {
  productionOrderPositionEventDetailResolver,
  productionOrderPositionEventListResolver,
  productionOrderPositionEventNewResolver,
} from './production-order-position-event/data-access/production-order-position-event.resolvers';
import {
  productionOrderPositionDetailResolver,
  productionOrderPositionListResolver,
  productionOrderPositionNewResolver,
} from './production-order-position/data-access/production-order-position.resolvers';
import {
  roomDetailResolver,
  roomListResolver,
  roomNewResolver,
} from './room/data-access/room.resolvers';

export const productionPlanningRoutes: Routes = [
  {
    path: 'production-center',
    loadComponent: () => import('./production-center/features/production-center-list.component'),
    resolve: { pagination: productionCenterListResolver },
  },
  {
    path: 'production-center/new',
    loadComponent: () => import('./production-center/features/production-center-detail.component'),
    data: { mode: 'new' },
    resolve: { init: productionCenterNewResolver },
  },
  {
    path: 'production-center/edit/:id',
    loadComponent: () => import('./production-center/features/production-center-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: productionCenterDetailResolver },
  },
  {
    path: 'room',
    loadComponent: () => import('./room/features/room-list.component'),
    resolve: { pagination: roomListResolver },
  },
  {
    path: 'room/new',
    loadComponent: () => import('./room/features/room-detail.component'),
    data: { mode: 'new' },
    resolve: { init: roomNewResolver },
  },
  {
    path: 'room/edit/:id',
    loadComponent: () => import('./room/features/room-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: roomDetailResolver },
  },
  {
    path: 'product',
    loadComponent: () => import('./product/features/product-list.component'),
    resolve: { pagination: productListResolver },
  },
  {
    path: 'product/new',
    loadComponent: () => import('./product/features/product-detail.component'),
    data: { mode: 'new' },
    resolve: { init: productNewResolver },
  },
  {
    path: 'product/edit/:id',
    loadComponent: () => import('./product/features/product-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: productDetailResolver },
  },
  {
    path: 'process',
    loadComponent: () => import('./process/features/process-list.component'),
    resolve: { pagination: processListResolver },
  },
  {
    path: 'process/new',
    loadComponent: () => import('./process/features/process-detail.component'),
    data: { mode: 'new' },
    resolve: { init: processNewResolver },
  },
  {
    path: 'process/edit/:id',
    loadComponent: () => import('./process/features/process-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: processDetailResolver },
  },
  {
    path: 'issue-type',
    loadComponent: () => import('./issue-type/features/issue-type-list.component'),
    resolve: { pagination: issueTypeListResolver },
  },
  {
    path: 'issue-type/new',
    loadComponent: () => import('./issue-type/features/issue-type-detail.component'),
    data: { mode: 'new' },
    resolve: { init: issueTypeNewResolver },
  },
  {
    path: 'issue-type/edit/:id',
    loadComponent: () => import('./issue-type/features/issue-type-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: issueTypeDetailResolver },
  },
  {
    path: 'equipment-format',
    loadComponent: () => import('./equipment-format/features/equipment-format-list.component'),
    resolve: { pagination: equipmentFormatListResolver },
  },
  {
    path: 'equipment-format/new',
    loadComponent: () => import('./equipment-format/features/equipment-format-detail.component'),
    data: { mode: 'new' },
    resolve: { init: equipmentFormatNewResolver },
  },
  {
    path: 'equipment-format/edit/:id',
    loadComponent: () => import('./equipment-format/features/equipment-format-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: equipmentFormatDetailResolver },
  },
  {
    path: 'production-order-position',
    loadComponent: () =>
      import('./production-order-position/features/production-order-position-list.component'),
    resolve: { pagination: productionOrderPositionListResolver },
  },
  {
    path: 'production-order-position/new',
    loadComponent: () =>
      import('./production-order-position/features/production-order-position-detail.component'),
    data: { mode: 'new' },
    resolve: { init: productionOrderPositionNewResolver },
  },
  {
    path: 'production-order-position/edit/:id',
    loadComponent: () =>
      import('./production-order-position/features/production-order-position-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: productionOrderPositionDetailResolver },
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
    loadComponent: () =>
      import('./production-dashboard/features/production-dashboard.component'),
    resolve: { data: productionDashboardResolver },
  },
  // #endregion
];
