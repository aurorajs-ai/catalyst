/**
 * @aurora-catalyst-generated
 * @source blueprint/automation
 */
import {
  AutomationHandlers,
  AutomationRepositories,
  AutomationServices,
} from '@app/automation/index.js';
/* #region customizations */
import {
  AutomationRulesEngineBuiltInOperatorsRegistration,
  AutomationRulesEngineDefinitionCatalogService,
  AutomationRulesEngineMoveToStateService,
  AutomationRulesEngineRegistryService,
  AutomationRulesEngineRenumberService,
  AutomationRulesEngineStateCodeOptionsService,
  AutomationRulesEngineWritePlanExecutorService,
} from '@app/automation/shared/index.js';
import {
  AutomationRulesEngineEvaluatorAdapter,
  AutomationRulesEngineRegistrarAdapter,
} from '@bridges/automation/rules-engine/adapters/index.js';
/* #endregion customizations */
import { boundedContexts, permissions } from '@app/automation/automation.seed.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import {
  AutomationStateMachineReaderAdapter,
  AutomationStateMachineRegistrarAdapter,
  AutomationStateMachineTransitionerAdapter,
} from '@bridges/automation/state-machine/adapters/index.js';
import { Module } from '@nestjs/common';
import {
  AutomationRulesEngineActionTypeApiControllers,
  AutomationRulesEngineActionTypeApiResolvers,
} from './rules-engine-action-type/index.js';
import {
  AutomationRulesEngineActionApiControllers,
  AutomationRulesEngineActionApiResolvers,
} from './rules-engine-action/index.js';
import {
  AutomationRulesEngineConditionApiControllers,
  AutomationRulesEngineConditionApiResolvers,
} from './rules-engine-condition/index.js';
import {
  AutomationRulesEngineDecisionApiControllers,
  AutomationRulesEngineDecisionApiResolvers,
} from './rules-engine-decision/index.js';
import {
  AutomationRulesEngineDefinitionCellApiControllers,
  AutomationRulesEngineDefinitionCellApiResolvers,
} from './rules-engine-definition-cell/index.js';
import {
  AutomationRulesEngineDefinitionColumnApiControllers,
  AutomationRulesEngineDefinitionColumnApiResolvers,
} from './rules-engine-definition-column/index.js';
import {
  AutomationRulesEngineDefinitionRowApiControllers,
  AutomationRulesEngineDefinitionRowApiResolvers,
} from './rules-engine-definition-row/index.js';
import {
  AutomationRulesEngineDefinitionApiControllers,
  AutomationRulesEngineDefinitionApiResolvers,
} from './rules-engine-definition/index.js';
import {
  AutomationRulesEngineEntityApiControllers,
  AutomationRulesEngineEntityApiResolvers,
} from './rules-engine-entity/index.js';
import {
  AutomationRulesEngineFieldApiControllers,
  AutomationRulesEngineFieldApiResolvers,
} from './rules-engine-field/index.js';
import {
  AutomationRulesEngineOperatorApiControllers,
  AutomationRulesEngineOperatorApiResolvers,
} from './rules-engine-operator/index.js';
import {
  AutomationRulesEngineRuleApiControllers,
  AutomationRulesEngineRuleApiResolvers,
} from './rules-engine-rule/index.js';
import {
  AutomationStateMachineCategoryApiControllers,
  AutomationStateMachineCategoryApiResolvers,
} from './state-machine-category/index.js';
import {
  AutomationStateMachineHistoryApiControllers,
  AutomationStateMachineHistoryApiResolvers,
} from './state-machine-history/index.js';
import {
  AutomationStateMachineMachineApiControllers,
  AutomationStateMachineMachineApiResolvers,
} from './state-machine-machine/index.js';
import {
  AutomationStateMachineStateApiControllers,
  AutomationStateMachineStateApiResolvers,
} from './state-machine-state/index.js';
import {
  AutomationStateMachineTransitionRoleApiControllers,
  AutomationStateMachineTransitionRoleApiResolvers,
} from './state-machine-transition-role/index.js';
import {
  AutomationStateMachineTransitionApiControllers,
  AutomationStateMachineTransitionApiResolvers,
} from './state-machine-transition/index.js';

@Module({
  imports: [SharedModule],
  controllers: [
    ...AutomationStateMachineMachineApiControllers,
    ...AutomationStateMachineCategoryApiControllers,
    ...AutomationStateMachineStateApiControllers,
    ...AutomationStateMachineTransitionApiControllers,
    ...AutomationStateMachineTransitionRoleApiControllers,
    ...AutomationStateMachineHistoryApiControllers,
    ...AutomationRulesEngineEntityApiControllers,
    ...AutomationRulesEngineFieldApiControllers,
    ...AutomationRulesEngineOperatorApiControllers,
    ...AutomationRulesEngineActionTypeApiControllers,
    ...AutomationRulesEngineRuleApiControllers,
    ...AutomationRulesEngineConditionApiControllers,
    ...AutomationRulesEngineActionApiControllers,
    ...AutomationRulesEngineDefinitionApiControllers,
    ...AutomationRulesEngineDefinitionColumnApiControllers,
    ...AutomationRulesEngineDefinitionRowApiControllers,
    ...AutomationRulesEngineDefinitionCellApiControllers,
    ...AutomationRulesEngineDecisionApiControllers,
  ],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    ...AutomationHandlers,
    ...AutomationServices,
    ...AutomationRepositories,
    // The three state-machine adapters implement the open-host IAutomationStateMachine{Registrar,
    // Transitioner,Reader} ports (add-configurable-state-machine, design.md D3). Zero-leak:
    // registered here so they inject the generated state-machine services intra-module without
    // exporting them. Only the adapters are exported; BridgesModule wires the port tokens via
    // useExisting.
    AutomationStateMachineRegistrarAdapter,
    AutomationStateMachineTransitionerAdapter,
    AutomationStateMachineReaderAdapter,
    /* #region customizations */
    // Rules engine (add-rules-engine, design.md D4/D5/D12). The two adapters implement the open-host
    // IAutomationRulesEngine{Registrar,Evaluator} ports (zero-leak, exported below); the registry,
    // the MOVE_TO_STATE service and the built-in operators boot provider
    // are internal and are NOT exported.
    AutomationRulesEngineRegistrarAdapter,
    AutomationRulesEngineEvaluatorAdapter,
    AutomationRulesEngineRegistryService,
    AutomationRulesEngineMoveToStateService,
    AutomationRulesEngineStateCodeOptionsService,
    AutomationRulesEngineBuiltInOperatorsRegistration,
    // Decision tables (add-rules-engine-decision-tables, design D3/D4/D9): the save validates
    // against the catalog service, the plan executor is the only writer of rules, conditions and
    // actions, and the renumber service ends every save, reorder and delete. Internal, not exported.
    AutomationRulesEngineDefinitionCatalogService,
    AutomationRulesEngineWritePlanExecutorService,
    AutomationRulesEngineRenumberService,
    /* #endregion customizations */
    ...AutomationStateMachineMachineApiResolvers,
    ...AutomationStateMachineCategoryApiResolvers,
    ...AutomationStateMachineStateApiResolvers,
    ...AutomationStateMachineTransitionApiResolvers,
    ...AutomationStateMachineTransitionRoleApiResolvers,
    ...AutomationStateMachineHistoryApiResolvers,
    ...AutomationRulesEngineEntityApiResolvers,
    ...AutomationRulesEngineFieldApiResolvers,
    ...AutomationRulesEngineOperatorApiResolvers,
    ...AutomationRulesEngineActionTypeApiResolvers,
    ...AutomationRulesEngineRuleApiResolvers,
    ...AutomationRulesEngineConditionApiResolvers,
    ...AutomationRulesEngineActionApiResolvers,
    ...AutomationRulesEngineDefinitionApiResolvers,
    ...AutomationRulesEngineDefinitionColumnApiResolvers,
    ...AutomationRulesEngineDefinitionRowApiResolvers,
    ...AutomationRulesEngineDefinitionCellApiResolvers,
    ...AutomationRulesEngineDecisionApiResolvers,
  ],
  exports: [
    AutomationStateMachineRegistrarAdapter,
    AutomationStateMachineTransitionerAdapter,
    AutomationStateMachineReaderAdapter,
    /* #region customizations */
    AutomationRulesEngineRegistrarAdapter,
    AutomationRulesEngineEvaluatorAdapter,
    /* #endregion customizations */
  ],
})
export class AutomationModule {}
