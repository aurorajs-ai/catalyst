/**
 * @aurora-catalyst-generated
 * @source blueprint/automation
 */
import type { Routes } from '@angular/router';
import {
  rulesEngineActionTypeDetailResolver,
  rulesEngineActionTypeListResolver,
} from './rules-engine-action-type/data-access';
import {
  rulesEngineDecisionDetailResolver,
  rulesEngineDecisionListResolver,
} from './rules-engine-decision/data-access';
import { rulesEngineDefinitionPanelResolver } from './rules-engine-definition/data-access';
import {
  rulesEngineEntityDetailResolver,
  rulesEngineEntityListResolver,
} from './rules-engine-entity/data-access';
import {
  rulesEngineFieldDetailResolver,
  rulesEngineFieldListResolver,
} from './rules-engine-field/data-access';
import {
  rulesEngineOperatorDetailResolver,
  rulesEngineOperatorListResolver,
} from './rules-engine-operator/data-access';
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

export const automationRoutes: Routes = [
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
  {
    path: 'rules-engine-definition',
    loadComponent: () =>
      import('./rules-engine-definition/features/rules-engine-definition-panel.page'),
    resolve: { entities: rulesEngineDefinitionPanelResolver },
  },
  {
    path: 'rules-engine-definition/new',
    loadComponent: () =>
      import('./rules-engine-definition/features/rules-engine-definition-detail.page'),
    canDeactivate: [(page: { canLeave(): Promise<boolean> }) => page.canLeave()],
  },
  {
    path: 'rules-engine-definition/:id',
    loadComponent: () =>
      import('./rules-engine-definition/features/rules-engine-definition-detail.page'),
    canDeactivate: [(page: { canLeave(): Promise<boolean> }) => page.canLeave()],
  },
  {
    path: 'rules-engine-entity',
    loadComponent: () =>
      import('./rules-engine-entity/features/rules-engine-entity-list.component'),
    resolve: { pagination: rulesEngineEntityListResolver },
  },
  {
    path: 'rules-engine-entity/edit/:id',
    loadComponent: () =>
      import('./rules-engine-entity/features/rules-engine-entity-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: rulesEngineEntityDetailResolver },
  },
  {
    path: 'rules-engine-field',
    loadComponent: () => import('./rules-engine-field/features/rules-engine-field-list.component'),
    resolve: { pagination: rulesEngineFieldListResolver },
  },
  {
    path: 'rules-engine-field/edit/:id',
    loadComponent: () =>
      import('./rules-engine-field/features/rules-engine-field-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: rulesEngineFieldDetailResolver },
  },
  {
    path: 'rules-engine-operator',
    loadComponent: () =>
      import('./rules-engine-operator/features/rules-engine-operator-list.component'),
    resolve: { pagination: rulesEngineOperatorListResolver },
  },
  {
    path: 'rules-engine-operator/edit/:id',
    loadComponent: () =>
      import('./rules-engine-operator/features/rules-engine-operator-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: rulesEngineOperatorDetailResolver },
  },
  {
    path: 'rules-engine-action-type',
    loadComponent: () =>
      import('./rules-engine-action-type/features/rules-engine-action-type-list.component'),
    resolve: { pagination: rulesEngineActionTypeListResolver },
  },
  {
    path: 'rules-engine-action-type/edit/:id',
    loadComponent: () =>
      import('./rules-engine-action-type/features/rules-engine-action-type-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: rulesEngineActionTypeDetailResolver },
  },
  {
    path: 'state-machine-state/new/:id/:langId',
    loadComponent: () =>
      import('./state-machine-state/features/state-machine-state-detail.component'),
    data: { mode: 'new' },
    resolve: { init: stateMachineStateNewResolver },
  },
  {
    path: 'state-machine-state/edit/:id/:langId',
    loadComponent: () =>
      import('./state-machine-state/features/state-machine-state-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: stateMachineStateDetailResolver },
  },
  {
    path: 'rules-engine-decision',
    loadComponent: () =>
      import('./rules-engine-decision/features/rules-engine-decision-list.component'),
    resolve: { pagination: rulesEngineDecisionListResolver },
  },
  {
    path: 'rules-engine-decision/:id',
    loadComponent: () =>
      import('./rules-engine-decision/features/rules-engine-decision-detail.component'),
    resolve: { item: rulesEngineDecisionDetailResolver },
  },
];
