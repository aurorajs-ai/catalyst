import {
  ToolsKeyValueHandlers,
  ToolsKeyValueModel,
  ToolsKeyValueServices,
  ToolsSequelizeKeyValueRepository,
} from './key-value';

/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
export const ToolsHandlers = [...ToolsKeyValueHandlers];
export const ToolsServices = [...ToolsKeyValueServices];
export const ToolsModels = [ToolsKeyValueModel];
export const ToolsRepositories = [ToolsSequelizeKeyValueRepository];
