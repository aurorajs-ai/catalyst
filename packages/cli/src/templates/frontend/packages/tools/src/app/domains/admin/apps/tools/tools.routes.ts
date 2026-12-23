/**
 * @aurora-catalyst-generated
 * @source blueprint/tools
 */
import type { Routes } from '@angular/router';
import { agentDetailResolver, agentListResolver } from './agent/data-access';
import { assistantConversationListResolver } from './assistant-conversation/data-access';
import { assistantUsagePolicyListResolver } from './assistant-usage-policy/data-access';
import { assistantUsageListResolver } from './assistant-usage/data-access';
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
  fileStorageDetailResolver,
  fileStorageListResolver,
  fileStorageNewResolver,
} from './file-storage/data-access';
import {
  keyValueDetailResolver,
  keyValueListResolver,
  keyValueNewResolver,
} from './key-value/data-access';
import {
  mailboxDetailResolver,
  mailboxListResolver,
  mailboxNewResolver,
} from './mailbox/data-access';
import { migrationDetailResolver, migrationListResolver } from './migration/data-access';
import { procedureDetailResolver, procedureListResolver } from './procedure/data-access';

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
    path: 'mailbox',
    loadComponent: () => import('./mailbox/features/mailbox-list.component'),
    resolve: { pagination: mailboxListResolver },
  },
  {
    path: 'mailbox/new',
    loadComponent: () => import('./mailbox/features/mailbox-detail.component'),
    data: { mode: 'new' },
    resolve: { init: mailboxNewResolver },
  },
  {
    path: 'mailbox/edit/:id',
    loadComponent: () => import('./mailbox/features/mailbox-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: mailboxDetailResolver },
  },
  {
    path: 'assistant-usage-policy',
    loadComponent: () =>
      import('./assistant-usage-policy/features/assistant-usage-policy-list.component'),
    resolve: { pagination: assistantUsagePolicyListResolver },
  },
  {
    path: 'assistant-usage',
    loadComponent: () => import('./assistant-usage/features/assistant-usage-list.component'),
    resolve: { pagination: assistantUsageListResolver },
  },
  {
    path: 'assistant-conversation',
    loadComponent: () =>
      import('./assistant-conversation/features/assistant-conversation-list.component'),
    resolve: { pagination: assistantConversationListResolver },
  },
  {
    path: 'file-storage',
    loadComponent: () => import('./file-storage/features/file-storage-list.component'),
    resolve: { pagination: fileStorageListResolver },
  },
  {
    path: 'file-storage/new',
    loadComponent: () => import('./file-storage/features/file-storage-detail.component'),
    data: { mode: 'new' },
    resolve: { init: fileStorageNewResolver },
  },
  {
    path: 'file-storage/edit/:id',
    loadComponent: () => import('./file-storage/features/file-storage-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: fileStorageDetailResolver },
  },
  {
    path: 'agent',
    loadComponent: () => import('./agent/features/agent-list.component'),
    resolve: { pagination: agentListResolver },
  },
  {
    path: 'agent/edit/:id',
    loadComponent: () => import('./agent/features/agent-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: agentDetailResolver },
  },
];
