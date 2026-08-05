/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import type { Routes } from '@angular/router';
import {
  customFieldDefinitionDetailResolver,
  customFieldDefinitionListResolver,
  customFieldDefinitionNewResolver,
} from './custom-field-definition/data-access/custom-field-definition.resolvers';
import {
  customFieldEntityDetailResolver,
  customFieldEntityListResolver,
  customFieldEntityNewResolver,
} from './custom-field-entity/data-access/custom-field-entity.resolvers';
import {
  customFieldGroupDetailResolver,
  customFieldGroupListResolver,
  customFieldGroupNewResolver,
} from './custom-field-group/data-access/custom-field-group.resolvers';
import {
  customFieldOptionDetailResolver,
  customFieldOptionListResolver,
  customFieldOptionNewResolver,
} from './custom-field-option/data-access/custom-field-option.resolvers';
import {
  keyValueDetailResolver,
  keyValueListResolver,
  keyValueNewResolver,
} from './key-value/data-access/key-value.resolvers';
import {
  migrationDetailResolver,
  migrationListResolver,
} from './migration/data-access/migration.resolvers';
import {
  procedureDetailResolver,
  procedureListResolver,
} from './procedure/data-access/procedure.resolvers';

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
];
