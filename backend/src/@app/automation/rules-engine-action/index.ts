/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleRulesEngineActionRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-action.repository.js';
export { automationRulesEngineActionTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-action.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineActionService } from './application/create/automation-create-rules-engine-action.service.js';
import { AutomationDeleteRulesEngineActionByIdService } from './application/delete/automation-delete-rules-engine-action-by-id.service.js';
import { AutomationFindRulesEngineActionByIdService } from './application/find/automation-find-rules-engine-action-by-id.service.js';
import { AutomationFindRulesEngineActionService } from './application/find/automation-find-rules-engine-action.service.js';
import { AutomationGetRulesEngineActionsService } from './application/get/automation-get-rules-engine-actions.service.js';
import { AutomationPaginateRulesEngineActionsService } from './application/paginate/automation-paginate-rules-engine-actions.service.js';
import { AutomationUpdateRulesEngineActionByIdService } from './application/update/automation-update-rules-engine-action-by-id.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineActionHandler } from './application/create/automation-create-rules-engine-action.handler.js';
import { AutomationDeleteRulesEngineActionByIdHandler } from './application/delete/automation-delete-rules-engine-action-by-id.handler.js';
import { AutomationFindRulesEngineActionByIdHandler } from './application/find/automation-find-rules-engine-action-by-id.handler.js';
import { AutomationFindRulesEngineActionHandler } from './application/find/automation-find-rules-engine-action.handler.js';
import { AutomationGetRulesEngineActionsHandler } from './application/get/automation-get-rules-engine-actions.handler.js';
import { AutomationPaginateRulesEngineActionsHandler } from './application/paginate/automation-paginate-rules-engine-actions.handler.js';
import { AutomationUpdateRulesEngineActionByIdHandler } from './application/update/automation-update-rules-engine-action-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineActionService,
  AutomationDeleteRulesEngineActionByIdService,
  AutomationFindRulesEngineActionByIdService,
  AutomationFindRulesEngineActionService,
  AutomationGetRulesEngineActionsService,
  AutomationPaginateRulesEngineActionsService,
  AutomationUpdateRulesEngineActionByIdService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineActionHandler,
  AutomationDeleteRulesEngineActionByIdHandler,
  AutomationFindRulesEngineActionByIdHandler,
  AutomationFindRulesEngineActionHandler,
  AutomationGetRulesEngineActionsHandler,
  AutomationPaginateRulesEngineActionsHandler,
  AutomationUpdateRulesEngineActionByIdHandler,
};

export const AutomationRulesEngineActionHandlers = [
  AutomationCreateRulesEngineActionHandler,
  AutomationPaginateRulesEngineActionsHandler,
  AutomationGetRulesEngineActionsHandler,
  AutomationFindRulesEngineActionByIdHandler,
  AutomationFindRulesEngineActionHandler,
  AutomationUpdateRulesEngineActionByIdHandler,
  AutomationDeleteRulesEngineActionByIdHandler,
];

export const AutomationRulesEngineActionServices = [
  AutomationCreateRulesEngineActionService,
  AutomationPaginateRulesEngineActionsService,
  AutomationGetRulesEngineActionsService,
  AutomationFindRulesEngineActionService,
  AutomationFindRulesEngineActionByIdService,
  AutomationUpdateRulesEngineActionByIdService,
  AutomationDeleteRulesEngineActionByIdService,
];
