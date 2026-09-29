/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
// 1 - export DTOs
export { ToolsStateMachineHistoryDto } from './dto/tools-state-machine-history.dto.js';
export { ToolsUpdateStateMachineHistoriesDto } from './dto/tools-update-state-machine-histories.dto.js';

// 2 - export controllers
export {
  ToolsFindStateMachineHistoryByIdController,
  ToolsFindStateMachineHistoryController,
  ToolsGetStateMachineHistoriesController,
  ToolsPaginateStateMachineHistoriesController,
};

// 3 - export resolvers
export {
  ToolsFindStateMachineHistoryByIdResolver,
  ToolsFindStateMachineHistoryResolver,
  ToolsGetStateMachineHistoriesResolver,
  ToolsPaginateStateMachineHistoriesResolver,
};

// 4 - import controllers
import { ToolsFindStateMachineHistoryByIdController } from './controllers/tools-find-state-machine-history-by-id.controller.js';
import { ToolsFindStateMachineHistoryController } from './controllers/tools-find-state-machine-history.controller.js';
import { ToolsGetStateMachineHistoriesController } from './controllers/tools-get-state-machine-histories.controller.js';
import { ToolsPaginateStateMachineHistoriesController } from './controllers/tools-paginate-state-machine-histories.controller.js';

// 5 - import resolvers
import { ToolsFindStateMachineHistoryByIdResolver } from './resolvers/tools-find-state-machine-history-by-id.resolver.js';
import { ToolsFindStateMachineHistoryResolver } from './resolvers/tools-find-state-machine-history.resolver.js';
import { ToolsGetStateMachineHistoriesResolver } from './resolvers/tools-get-state-machine-histories.resolver.js';
import { ToolsPaginateStateMachineHistoriesResolver } from './resolvers/tools-paginate-state-machine-histories.resolver.js';

export const ToolsStateMachineHistoryApiControllers = [
  ToolsPaginateStateMachineHistoriesController,
  ToolsGetStateMachineHistoriesController,
  ToolsFindStateMachineHistoryByIdController,
  ToolsFindStateMachineHistoryController,
];

export const ToolsStateMachineHistoryApiResolvers = [
  ToolsPaginateStateMachineHistoriesResolver,
  ToolsGetStateMachineHistoriesResolver,
  ToolsFindStateMachineHistoryByIdResolver,
  ToolsFindStateMachineHistoryResolver,
];
