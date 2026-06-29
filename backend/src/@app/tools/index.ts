import {
  ToolsKeyValueHandlers,
  ToolsKeyValueModel,
  ToolsKeyValueServices,
  ToolsSequelizeKeyValueRepository,
} from './key-value';
import {
  ToolsMigrationHandlers,
  ToolsMigrationModel,
  ToolsMigrationServices,
  ToolsSequelizeMigrationRepository,
} from './migration';
import {
  ToolsProcedureHandlers,
  ToolsProcedureModel,
  ToolsProcedureServices,
  ToolsSequelizeProcedureRepository,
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
export const ToolsModels = [ToolsKeyValueModel, ToolsProcedureModel, ToolsMigrationModel];
export const ToolsRepositories = [
  ToolsSequelizeKeyValueRepository,
  ToolsSequelizeProcedureRepository,
  ToolsSequelizeMigrationRepository,
];
