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
];
export const ToolsServices = [
  ...ToolsKeyValueServices,
  ...ToolsProcedureServices,
  ...ToolsMigrationServices,
];
export const ToolsRepositories = [
  ToolsDrizzleKeyValueRepository,
  ToolsDrizzleMigrationRepository,
  ToolsDrizzleProcedureRepository,
];
