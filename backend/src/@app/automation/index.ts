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
];
export const AutomationServices = [
  ...AutomationStateMachineMachineServices,
  ...AutomationStateMachineCategoryServices,
  ...AutomationStateMachineStateServices,
  ...AutomationStateMachineTransitionServices,
  ...AutomationStateMachineTransitionRoleServices,
  ...AutomationStateMachineHistoryServices,
];
export const AutomationRepositories = [
  AutomationDrizzleStateMachineMachineRepository,
  AutomationDrizzleStateMachineCategoryRepository,
  AutomationDrizzleStateMachineStateRepository,
  AutomationDrizzleStateMachineTransitionRepository,
  AutomationDrizzleStateMachineTransitionRoleRepository,
  AutomationDrizzleStateMachineHistoryRepository,
];
