import {
  AutomationDrizzleRulesEngineActionTypeRepository,
  AutomationRulesEngineActionTypeHandlers,
  AutomationRulesEngineActionTypeServices,
} from './rules-engine-action-type/index.js';
import {
  AutomationDrizzleRulesEngineActionRepository,
  AutomationRulesEngineActionHandlers,
  AutomationRulesEngineActionServices,
} from './rules-engine-action/index.js';
import {
  AutomationDrizzleRulesEngineConditionRepository,
  AutomationRulesEngineConditionHandlers,
  AutomationRulesEngineConditionServices,
} from './rules-engine-condition/index.js';
import {
  AutomationDrizzleRulesEngineDecisionRepository,
  AutomationRulesEngineDecisionHandlers,
  AutomationRulesEngineDecisionServices,
} from './rules-engine-decision/index.js';
import {
  AutomationDrizzleRulesEngineDefinitionCellRepository,
  AutomationRulesEngineDefinitionCellHandlers,
  AutomationRulesEngineDefinitionCellServices,
} from './rules-engine-definition-cell/index.js';
import {
  AutomationDrizzleRulesEngineDefinitionColumnRepository,
  AutomationRulesEngineDefinitionColumnHandlers,
  AutomationRulesEngineDefinitionColumnServices,
} from './rules-engine-definition-column/index.js';
import {
  AutomationDrizzleRulesEngineDefinitionRowRepository,
  AutomationRulesEngineDefinitionRowHandlers,
  AutomationRulesEngineDefinitionRowServices,
} from './rules-engine-definition-row/index.js';
import {
  AutomationDrizzleRulesEngineDefinitionRepository,
  AutomationRulesEngineDefinitionHandlers,
  AutomationRulesEngineDefinitionServices,
} from './rules-engine-definition/index.js';
import {
  AutomationDrizzleRulesEngineEntityRepository,
  AutomationRulesEngineEntityHandlers,
  AutomationRulesEngineEntityServices,
} from './rules-engine-entity/index.js';
import {
  AutomationDrizzleRulesEngineFieldRepository,
  AutomationRulesEngineFieldHandlers,
  AutomationRulesEngineFieldServices,
} from './rules-engine-field/index.js';
import {
  AutomationDrizzleRulesEngineOperatorRepository,
  AutomationRulesEngineOperatorHandlers,
  AutomationRulesEngineOperatorServices,
} from './rules-engine-operator/index.js';
import {
  AutomationDrizzleRulesEngineRuleRepository,
  AutomationRulesEngineRuleHandlers,
  AutomationRulesEngineRuleServices,
} from './rules-engine-rule/index.js';
import {
  AutomationDrizzleStateMachineCategoryRepository,
  AutomationStateMachineCategoryHandlers,
  AutomationStateMachineCategoryServices,
} from './state-machine-category/index.js';
import {
  AutomationDrizzleStateMachineHistoryRepository,
  AutomationStateMachineHistoryHandlers,
  AutomationStateMachineHistoryServices,
} from './state-machine-history/index.js';
import {
  AutomationDrizzleStateMachineMachineRepository,
  AutomationStateMachineMachineHandlers,
  AutomationStateMachineMachineServices,
} from './state-machine-machine/index.js';
import {
  AutomationDrizzleStateMachineStateRepository,
  AutomationStateMachineStateHandlers,
  AutomationStateMachineStateServices,
} from './state-machine-state/index.js';
import {
  AutomationDrizzleStateMachineTransitionRoleRepository,
  AutomationStateMachineTransitionRoleHandlers,
  AutomationStateMachineTransitionRoleServices,
} from './state-machine-transition-role/index.js';
import {
  AutomationDrizzleStateMachineTransitionRepository,
  AutomationStateMachineTransitionHandlers,
  AutomationStateMachineTransitionServices,
} from './state-machine-transition/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/automation
 */
export const AutomationHandlers = [
  ...AutomationStateMachineMachineHandlers,
  ...AutomationStateMachineCategoryHandlers,
  ...AutomationStateMachineStateHandlers,
  ...AutomationStateMachineTransitionHandlers,
  ...AutomationStateMachineTransitionRoleHandlers,
  ...AutomationStateMachineHistoryHandlers,
  ...AutomationRulesEngineEntityHandlers,
  ...AutomationRulesEngineFieldHandlers,
  ...AutomationRulesEngineOperatorHandlers,
  ...AutomationRulesEngineActionTypeHandlers,
  ...AutomationRulesEngineRuleHandlers,
  ...AutomationRulesEngineConditionHandlers,
  ...AutomationRulesEngineActionHandlers,
  ...AutomationRulesEngineDefinitionHandlers,
  ...AutomationRulesEngineDefinitionColumnHandlers,
  ...AutomationRulesEngineDefinitionRowHandlers,
  ...AutomationRulesEngineDefinitionCellHandlers,
  ...AutomationRulesEngineDecisionHandlers,
];
export const AutomationServices = [
  ...AutomationStateMachineMachineServices,
  ...AutomationStateMachineCategoryServices,
  ...AutomationStateMachineStateServices,
  ...AutomationStateMachineTransitionServices,
  ...AutomationStateMachineTransitionRoleServices,
  ...AutomationStateMachineHistoryServices,
  ...AutomationRulesEngineEntityServices,
  ...AutomationRulesEngineFieldServices,
  ...AutomationRulesEngineOperatorServices,
  ...AutomationRulesEngineActionTypeServices,
  ...AutomationRulesEngineRuleServices,
  ...AutomationRulesEngineConditionServices,
  ...AutomationRulesEngineActionServices,
  ...AutomationRulesEngineDefinitionServices,
  ...AutomationRulesEngineDefinitionColumnServices,
  ...AutomationRulesEngineDefinitionRowServices,
  ...AutomationRulesEngineDefinitionCellServices,
  ...AutomationRulesEngineDecisionServices,
];
export const AutomationRepositories = [
  AutomationDrizzleStateMachineMachineRepository,
  AutomationDrizzleStateMachineCategoryRepository,
  AutomationDrizzleStateMachineStateRepository,
  AutomationDrizzleStateMachineTransitionRepository,
  AutomationDrizzleStateMachineTransitionRoleRepository,
  AutomationDrizzleStateMachineHistoryRepository,
  AutomationDrizzleRulesEngineEntityRepository,
  AutomationDrizzleRulesEngineFieldRepository,
  AutomationDrizzleRulesEngineOperatorRepository,
  AutomationDrizzleRulesEngineActionTypeRepository,
  AutomationDrizzleRulesEngineRuleRepository,
  AutomationDrizzleRulesEngineConditionRepository,
  AutomationDrizzleRulesEngineActionRepository,
  AutomationDrizzleRulesEngineDefinitionRepository,
  AutomationDrizzleRulesEngineDefinitionColumnRepository,
  AutomationDrizzleRulesEngineDefinitionRowRepository,
  AutomationDrizzleRulesEngineDefinitionCellRepository,
  AutomationDrizzleRulesEngineDecisionRepository,
];
