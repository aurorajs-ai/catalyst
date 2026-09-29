import {
  ToolsCustomFieldDefinitionHandlers,
  ToolsCustomFieldDefinitionServices,
  ToolsDrizzleCustomFieldDefinitionRepository,
} from './custom-field-definition/index.js';
import {
  ToolsCustomFieldEntityHandlers,
  ToolsCustomFieldEntityServices,
  ToolsDrizzleCustomFieldEntityRepository,
} from './custom-field-entity/index.js';
import {
  ToolsCustomFieldGroupHandlers,
  ToolsCustomFieldGroupServices,
  ToolsDrizzleCustomFieldGroupRepository,
} from './custom-field-group/index.js';
import {
  ToolsCustomFieldOptionHandlers,
  ToolsCustomFieldOptionServices,
  ToolsDrizzleCustomFieldOptionRepository,
} from './custom-field-option/index.js';
import {
  ToolsDrizzleKeyValueRepository,
  ToolsKeyValueHandlers,
  ToolsKeyValueServices,
} from './key-value/index.js';
import {
  ToolsDrizzleMigrationRepository,
  ToolsMigrationHandlers,
  ToolsMigrationServices,
} from './migration/index.js';
import {
  ToolsDrizzleProcedureRepository,
  ToolsProcedureHandlers,
  ToolsProcedureServices,
} from './procedure/index.js';
import {
  ToolsDrizzleStateMachineCategoryRepository,
  ToolsStateMachineCategoryHandlers,
  ToolsStateMachineCategoryServices,
} from './state-machine-category/index.js';
import {
  ToolsDrizzleStateMachineHistoryRepository,
  ToolsStateMachineHistoryHandlers,
  ToolsStateMachineHistoryServices,
} from './state-machine-history/index.js';
import {
  ToolsDrizzleStateMachineMachineRepository,
  ToolsStateMachineMachineHandlers,
  ToolsStateMachineMachineServices,
} from './state-machine-machine/index.js';
import {
  ToolsDrizzleStateMachineStateRepository,
  ToolsStateMachineStateHandlers,
  ToolsStateMachineStateServices,
} from './state-machine-state/index.js';
import {
  ToolsDrizzleStateMachineTransitionRoleRepository,
  ToolsStateMachineTransitionRoleHandlers,
  ToolsStateMachineTransitionRoleServices,
} from './state-machine-transition-role/index.js';
import {
  ToolsDrizzleStateMachineTransitionRepository,
  ToolsStateMachineTransitionHandlers,
  ToolsStateMachineTransitionServices,
} from './state-machine-transition/index.js';

/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
export const ToolsHandlers = [
  ...ToolsKeyValueHandlers,
  ...ToolsProcedureHandlers,
  ...ToolsMigrationHandlers,
  ...ToolsCustomFieldGroupHandlers,
  ...ToolsCustomFieldDefinitionHandlers,
  ...ToolsCustomFieldOptionHandlers,
  ...ToolsCustomFieldEntityHandlers,
  ...ToolsStateMachineMachineHandlers,
  ...ToolsStateMachineCategoryHandlers,
  ...ToolsStateMachineStateHandlers,
  ...ToolsStateMachineTransitionHandlers,
  ...ToolsStateMachineTransitionRoleHandlers,
  ...ToolsStateMachineHistoryHandlers,
];
export const ToolsServices = [
  ...ToolsKeyValueServices,
  ...ToolsProcedureServices,
  ...ToolsMigrationServices,
  ...ToolsCustomFieldGroupServices,
  ...ToolsCustomFieldDefinitionServices,
  ...ToolsCustomFieldOptionServices,
  ...ToolsCustomFieldEntityServices,
  ...ToolsStateMachineMachineServices,
  ...ToolsStateMachineCategoryServices,
  ...ToolsStateMachineStateServices,
  ...ToolsStateMachineTransitionServices,
  ...ToolsStateMachineTransitionRoleServices,
  ...ToolsStateMachineHistoryServices,
];
export const ToolsRepositories = [
  ToolsDrizzleKeyValueRepository,
  ToolsDrizzleMigrationRepository,
  ToolsDrizzleProcedureRepository,
  ToolsDrizzleCustomFieldGroupRepository,
  ToolsDrizzleCustomFieldDefinitionRepository,
  ToolsDrizzleCustomFieldOptionRepository,
  ToolsDrizzleCustomFieldEntityRepository,
  ToolsDrizzleStateMachineMachineRepository,
  ToolsDrizzleStateMachineCategoryRepository,
  ToolsDrizzleStateMachineStateRepository,
  ToolsDrizzleStateMachineTransitionRepository,
  ToolsDrizzleStateMachineTransitionRoleRepository,
  ToolsDrizzleStateMachineHistoryRepository,
];
