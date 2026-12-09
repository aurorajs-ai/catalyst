/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleStateMachineHistoryRepository } from './infrastructure/drizzle/automation-drizzle-state-machine-history.repository.js';
export { automationStateMachineHistoryTable } from './infrastructure/drizzle/automation-drizzle-state-machine-history.schema.js';

// 3 - import services
import { AutomationCreateStateMachineHistoryService } from './application/create/automation-create-state-machine-history.service.js';
import { AutomationFindStateMachineHistoryByIdService } from './application/find/automation-find-state-machine-history-by-id.service.js';
import { AutomationFindStateMachineHistoryService } from './application/find/automation-find-state-machine-history.service.js';
import { AutomationGetStateMachineHistoriesService } from './application/get/automation-get-state-machine-histories.service.js';
import { AutomationPaginateStateMachineHistoriesService } from './application/paginate/automation-paginate-state-machine-histories.service.js';

// 4 - import handlers
import { AutomationCreateStateMachineHistoryHandler } from './application/create/automation-create-state-machine-history.handler.js';
import { AutomationFindStateMachineHistoryByIdHandler } from './application/find/automation-find-state-machine-history-by-id.handler.js';
import { AutomationFindStateMachineHistoryHandler } from './application/find/automation-find-state-machine-history.handler.js';
import { AutomationGetStateMachineHistoriesHandler } from './application/get/automation-get-state-machine-histories.handler.js';
import { AutomationPaginateStateMachineHistoriesHandler } from './application/paginate/automation-paginate-state-machine-histories.handler.js';

// 5 - export services
export {
  AutomationCreateStateMachineHistoryService,
  AutomationFindStateMachineHistoryByIdService,
  AutomationFindStateMachineHistoryService,
  AutomationGetStateMachineHistoriesService,
  AutomationPaginateStateMachineHistoriesService,
};

// 6 - export handlers
export {
  AutomationCreateStateMachineHistoryHandler,
  AutomationFindStateMachineHistoryByIdHandler,
  AutomationFindStateMachineHistoryHandler,
  AutomationGetStateMachineHistoriesHandler,
  AutomationPaginateStateMachineHistoriesHandler,
};

export const AutomationStateMachineHistoryHandlers = [
  AutomationCreateStateMachineHistoryHandler,
  AutomationPaginateStateMachineHistoriesHandler,
  AutomationGetStateMachineHistoriesHandler,
  AutomationFindStateMachineHistoryByIdHandler,
  AutomationFindStateMachineHistoryHandler,
];

export const AutomationStateMachineHistoryServices = [
  AutomationCreateStateMachineHistoryService,
  AutomationPaginateStateMachineHistoriesService,
  AutomationGetStateMachineHistoriesService,
  AutomationFindStateMachineHistoryService,
  AutomationFindStateMachineHistoryByIdService,
];
