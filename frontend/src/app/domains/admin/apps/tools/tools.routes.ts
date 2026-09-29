/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import type { Routes } from '@angular/router';
import {
  customFieldDefinitionDetailResolver,
  customFieldDefinitionListResolver,
  customFieldDefinitionNewResolver,
} from './custom-field-definition/data-access';
import {
  customFieldEntityDetailResolver,
  customFieldEntityListResolver,
  customFieldEntityNewResolver,
} from './custom-field-entity/data-access';
import {
  customFieldGroupDetailResolver,
  customFieldGroupListResolver,
  customFieldGroupNewResolver,
} from './custom-field-group/data-access';
import {
  customFieldOptionDetailResolver,
  customFieldOptionListResolver,
  customFieldOptionNewResolver,
} from './custom-field-option/data-access';
import {
  keyValueDetailResolver,
  keyValueListResolver,
  keyValueNewResolver,
} from './key-value/data-access';
import { migrationDetailResolver, migrationListResolver } from './migration/data-access';
import { procedureDetailResolver, procedureListResolver } from './procedure/data-access';
import {
  stateMachineCategoryDetailResolver,
  stateMachineCategoryListResolver,
} from './state-machine-category/data-access';
import { stateMachineHistoryListResolver } from './state-machine-history/data-access';
import {
  stateMachineMachineDetailResolver,
  stateMachineMachineListResolver,
} from './state-machine-machine/data-access';
import {
  stateMachineStateDetailResolver,
  stateMachineStateListResolver,
  stateMachineStateNewResolver,
} from './state-machine-state/data-access';
import {
  stateMachineTransitionDetailResolver,
  stateMachineTransitionListResolver,
  stateMachineTransitionNewResolver,
} from './state-machine-transition/data-access';

export const toolsRoutes: Routes = [
  {
    path: 'key-value',
    loadComponent: () => import('./key-value/features/key-value-list.component'),
    resolve: { pagination: keyValueListResolver },
  },
  {
    path: 'key-value/new',
    loadComponent: () => import('./key-value/features/key-value-detail.component'),
    data: { mode: 'new' },
    resolve: { init: keyValueNewResolver },
  },
  {
    path: 'key-value/edit/:id',
    loadComponent: () => import('./key-value/features/key-value-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: keyValueDetailResolver },
  },
  {
    path: 'procedure',
    loadComponent: () => import('./procedure/features/procedure-list.component'),
    resolve: { pagination: procedureListResolver },
  },
  {
    path: 'procedure/view/:id',
    loadComponent: () => import('./procedure/features/procedure-detail.component'),
    data: { mode: 'view' },
    resolve: { item: procedureDetailResolver },
  },
  {
    path: 'migration',
    loadComponent: () => import('./migration/features/migration-list.component'),
    resolve: { pagination: migrationListResolver },
  },
  {
    path: 'migration/view/:id',
    loadComponent: () => import('./migration/features/migration-detail.component'),
    data: { mode: 'view' },
    resolve: { item: migrationDetailResolver },
  },
  {
    path: 'custom-field-group',
    loadComponent: () => import('./custom-field-group/features/custom-field-group-list.component'),
    resolve: { pagination: customFieldGroupListResolver },
  },
  {
    path: 'custom-field-group/new',
    loadComponent: () =>
      import('./custom-field-group/features/custom-field-group-detail.component'),
    data: { mode: 'new' },
    resolve: { init: customFieldGroupNewResolver },
  },
  {
    path: 'custom-field-group/edit/:id',
    loadComponent: () =>
      import('./custom-field-group/features/custom-field-group-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: customFieldGroupDetailResolver },
  },
  {
    path: 'custom-field-definition',
    loadComponent: () =>
      import('./custom-field-definition/features/custom-field-definition-list.component'),
    resolve: { pagination: customFieldDefinitionListResolver },
  },
  {
    path: 'custom-field-definition/new',
    loadComponent: () =>
      import('./custom-field-definition/features/custom-field-definition-detail.component'),
    data: { mode: 'new' },
    resolve: { init: customFieldDefinitionNewResolver },
  },
  {
    path: 'custom-field-definition/edit/:id',
    loadComponent: () =>
      import('./custom-field-definition/features/custom-field-definition-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: customFieldDefinitionDetailResolver },
  },
  {
    path: 'custom-field-option',
    loadComponent: () =>
      import('./custom-field-option/features/custom-field-option-list.component'),
    resolve: { pagination: customFieldOptionListResolver },
  },
  {
    path: 'custom-field-option/new',
    loadComponent: () =>
      import('./custom-field-option/features/custom-field-option-detail.component'),
    data: { mode: 'new' },
    resolve: { init: customFieldOptionNewResolver },
  },
  {
    path: 'custom-field-option/edit/:id',
    loadComponent: () =>
      import('./custom-field-option/features/custom-field-option-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: customFieldOptionDetailResolver },
  },
  {
    path: 'custom-field-group/new/:id/:langId',
    loadComponent: () =>
      import('./custom-field-group/features/custom-field-group-detail.component'),
    data: { mode: 'new' },
    resolve: { init: customFieldGroupNewResolver },
  },
  {
    path: 'custom-field-group/edit/:id/:langId',
    loadComponent: () =>
      import('./custom-field-group/features/custom-field-group-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: customFieldGroupDetailResolver },
  },
  {
    path: 'custom-field-entity',
    loadComponent: () =>
      import('./custom-field-entity/features/custom-field-entity-list.component'),
    resolve: { pagination: customFieldEntityListResolver },
  },
  {
    path: 'custom-field-entity/new',
    loadComponent: () =>
      import('./custom-field-entity/features/custom-field-entity-detail.component'),
    data: { mode: 'new' },
    resolve: { init: customFieldEntityNewResolver },
  },
  {
    path: 'custom-field-entity/edit/:id',
    loadComponent: () =>
      import('./custom-field-entity/features/custom-field-entity-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: customFieldEntityDetailResolver },
  },
  {
    path: 'custom-field-definition/new/:id/:langId',
    loadComponent: () =>
      import('./custom-field-definition/features/custom-field-definition-detail.component'),
    data: { mode: 'new' },
    resolve: { init: customFieldDefinitionNewResolver },
  },
  {
    path: 'custom-field-definition/edit/:id/:langId',
    loadComponent: () =>
      import('./custom-field-definition/features/custom-field-definition-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: customFieldDefinitionDetailResolver },
  },
  {
    path: 'custom-field-option/new/:id/:langId',
    loadComponent: () =>
      import('./custom-field-option/features/custom-field-option-detail.component'),
    data: { mode: 'new' },
    resolve: { init: customFieldOptionNewResolver },
  },
  {
    path: 'custom-field-option/edit/:id/:langId',
    loadComponent: () =>
      import('./custom-field-option/features/custom-field-option-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: customFieldOptionDetailResolver },
  },
  {
    path: 'state-machine-machine',
    loadComponent: () =>
      import('./state-machine-machine/features/state-machine-machine-list.component'),
    resolve: { pagination: stateMachineMachineListResolver },
  },
  {
    path: 'state-machine-machine/edit/:id',
    loadComponent: () =>
      import('./state-machine-machine/features/state-machine-machine-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: stateMachineMachineDetailResolver },
  },
  {
    path: 'state-machine-category',
    loadComponent: () =>
      import('./state-machine-category/features/state-machine-category-list.component'),
    resolve: { pagination: stateMachineCategoryListResolver },
  },
  {
    path: 'state-machine-category/edit/:id',
    loadComponent: () =>
      import('./state-machine-category/features/state-machine-category-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: stateMachineCategoryDetailResolver },
  },
  {
    path: 'state-machine-state',
    loadComponent: () =>
      import('./state-machine-state/features/state-machine-state-list.component'),
    resolve: { pagination: stateMachineStateListResolver },
  },
  {
    path: 'state-machine-state/new',
    loadComponent: () =>
      import('./state-machine-state/features/state-machine-state-detail.component'),
    data: { mode: 'new' },
    resolve: { init: stateMachineStateNewResolver },
  },
  {
    path: 'state-machine-state/edit/:id',
    loadComponent: () =>
      import('./state-machine-state/features/state-machine-state-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: stateMachineStateDetailResolver },
  },
  {
    path: 'state-machine-transition',
    loadComponent: () =>
      import('./state-machine-transition/features/state-machine-transition-list.component'),
    resolve: { pagination: stateMachineTransitionListResolver },
  },
  {
    path: 'state-machine-transition/new',
    loadComponent: () =>
      import('./state-machine-transition/features/state-machine-transition-detail.component'),
    data: { mode: 'new' },
    resolve: { init: stateMachineTransitionNewResolver },
  },
  {
    path: 'state-machine-transition/edit/:id',
    loadComponent: () =>
      import('./state-machine-transition/features/state-machine-transition-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: stateMachineTransitionDetailResolver },
  },
  {
    path: 'state-machine-history',
    loadComponent: () =>
      import('./state-machine-history/features/state-machine-history-list.component'),
    resolve: { pagination: stateMachineHistoryListResolver },
  },
];
