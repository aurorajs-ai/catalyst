import {
  ToolsCustomFieldDefinitionHandlers,
  ToolsCustomFieldDefinitionServices,
  ToolsDrizzleCustomFieldDefinitionRepository,
} from './custom-field-definition';
import {
  ToolsCustomFieldGroupHandlers,
  ToolsCustomFieldGroupServices,
  ToolsDrizzleCustomFieldGroupRepository,
} from './custom-field-group';
import {
  ToolsCustomFieldGroupEntityHandlers,
  ToolsCustomFieldGroupEntityServices,
  ToolsDrizzleCustomFieldGroupEntityRepository,
} from './custom-field-group-entity';
import {
  ToolsCustomFieldOptionHandlers,
  ToolsCustomFieldOptionServices,
  ToolsDrizzleCustomFieldOptionRepository,
} from './custom-field-option';
import {
  ToolsDrizzleKeyValueRepository,
  ToolsKeyValueHandlers,
  ToolsKeyValueServices,
} from './key-value';
import {
  ToolsDrizzleMigrationRepository,
  ToolsMigrationHandlers,
  ToolsMigrationServices,
} from './migration';
import {
  ToolsDrizzleProcedureRepository,
  ToolsProcedureHandlers,
  ToolsProcedureServices,
} from './procedure';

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
  ...ToolsCustomFieldGroupEntityHandlers,
];
export const ToolsServices = [
  ...ToolsKeyValueServices,
  ...ToolsProcedureServices,
  ...ToolsMigrationServices,
  ...ToolsCustomFieldGroupServices,
  ...ToolsCustomFieldDefinitionServices,
  ...ToolsCustomFieldOptionServices,
  ...ToolsCustomFieldGroupEntityServices,
];
export const ToolsRepositories = [
  ToolsDrizzleKeyValueRepository,
  ToolsDrizzleMigrationRepository,
  ToolsDrizzleProcedureRepository,
  ToolsDrizzleCustomFieldGroupRepository,
  ToolsDrizzleCustomFieldDefinitionRepository,
  ToolsDrizzleCustomFieldOptionRepository,
  ToolsDrizzleCustomFieldGroupEntityRepository,
];
