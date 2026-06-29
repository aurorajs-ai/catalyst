import {
  ToolsKeyValueHandlers,
  ToolsKeyValueModel,
  ToolsKeyValueServices,
  ToolsSequelizeKeyValueRepository,
} from './key-value';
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
export const ToolsHandlers = [...ToolsKeyValueHandlers, ...ToolsProcedureHandlers];
export const ToolsServices = [...ToolsKeyValueServices, ...ToolsProcedureServices];
export const ToolsModels = [ToolsKeyValueModel, ToolsProcedureModel];
export const ToolsRepositories = [
  ToolsSequelizeKeyValueRepository,
  ToolsSequelizeProcedureRepository,
];
