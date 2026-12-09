/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
// 1 - export DTOs
export { AutomationStateMachineHistoryDto } from './dto/automation-state-machine-history.dto.js';
export { AutomationUpdateStateMachineHistoriesDto } from './dto/automation-update-state-machine-histories.dto.js';

// 2 - export controllers
export {
  AutomationFindStateMachineHistoryByIdController,
  AutomationFindStateMachineHistoryController,
  AutomationGetStateMachineHistoriesController,
  AutomationPaginateStateMachineHistoriesController,
};

// 3 - export resolvers
export {
  AutomationFindStateMachineHistoryByIdResolver,
  AutomationFindStateMachineHistoryResolver,
  AutomationGetStateMachineHistoriesResolver,
  AutomationPaginateStateMachineHistoriesResolver,
};

// 4 - import controllers
import { AutomationFindStateMachineHistoryByIdController } from './controllers/automation-find-state-machine-history-by-id.controller.js';
import { AutomationFindStateMachineHistoryController } from './controllers/automation-find-state-machine-history.controller.js';
import { AutomationGetStateMachineHistoriesController } from './controllers/automation-get-state-machine-histories.controller.js';
import { AutomationPaginateStateMachineHistoriesController } from './controllers/automation-paginate-state-machine-histories.controller.js';

// 5 - import resolvers
import { AutomationFindStateMachineHistoryByIdResolver } from './resolvers/automation-find-state-machine-history-by-id.resolver.js';
import { AutomationFindStateMachineHistoryResolver } from './resolvers/automation-find-state-machine-history.resolver.js';
import { AutomationGetStateMachineHistoriesResolver } from './resolvers/automation-get-state-machine-histories.resolver.js';
import { AutomationPaginateStateMachineHistoriesResolver } from './resolvers/automation-paginate-state-machine-histories.resolver.js';

export const AutomationStateMachineHistoryApiControllers = [
  AutomationPaginateStateMachineHistoriesController,
  AutomationGetStateMachineHistoriesController,
  AutomationFindStateMachineHistoryByIdController,
  AutomationFindStateMachineHistoryController,
];

export const AutomationStateMachineHistoryApiResolvers = [
  AutomationPaginateStateMachineHistoriesResolver,
  AutomationGetStateMachineHistoriesResolver,
  AutomationFindStateMachineHistoryByIdResolver,
  AutomationFindStateMachineHistoryResolver,
];
