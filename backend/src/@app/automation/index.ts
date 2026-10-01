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
  AutomationDrizzleRulesEngineDestinationCodeMailboxRepository,
  AutomationRulesEngineDestinationCodeMailboxHandlers,
  AutomationRulesEngineDestinationCodeMailboxServices,
} from './rules-engine-destination-code-mailbox/index.js';
import {
  AutomationDrizzleRulesEngineDestinationCodeRepository,
  AutomationRulesEngineDestinationCodeHandlers,
  AutomationRulesEngineDestinationCodeServices,
} from './rules-engine-destination-code/index.js';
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
  AutomationDrizzleRulesEngineMailboxRepository,
  AutomationRulesEngineMailboxHandlers,
  AutomationRulesEngineMailboxServices,
} from './rules-engine-mailbox/index.js';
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
 * @source cliter/automation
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
  ...AutomationRulesEngineMailboxHandlers,
  ...AutomationRulesEngineDestinationCodeHandlers,
  ...AutomationRulesEngineDestinationCodeMailboxHandlers,
  ...AutomationRulesEngineRuleHandlers,
  ...AutomationRulesEngineConditionHandlers,
  ...AutomationRulesEngineActionHandlers,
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
  ...AutomationRulesEngineMailboxServices,
  ...AutomationRulesEngineDestinationCodeServices,
  ...AutomationRulesEngineDestinationCodeMailboxServices,
  ...AutomationRulesEngineRuleServices,
  ...AutomationRulesEngineConditionServices,
  ...AutomationRulesEngineActionServices,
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
  AutomationDrizzleRulesEngineMailboxRepository,
  AutomationDrizzleRulesEngineDestinationCodeRepository,
  AutomationDrizzleRulesEngineDestinationCodeMailboxRepository,
  AutomationDrizzleRulesEngineRuleRepository,
  AutomationDrizzleRulesEngineConditionRepository,
  AutomationDrizzleRulesEngineActionRepository,
];
