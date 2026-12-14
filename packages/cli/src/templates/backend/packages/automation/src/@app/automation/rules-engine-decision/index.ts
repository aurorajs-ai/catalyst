/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleRulesEngineDecisionRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-decision.repository.js';
export { automationRulesEngineDecisionTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-decision.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineDecisionService } from './application/create/automation-create-rules-engine-decision.service.js';
import { AutomationFindRulesEngineDecisionByIdService } from './application/find/automation-find-rules-engine-decision-by-id.service.js';
import { AutomationFindRulesEngineDecisionService } from './application/find/automation-find-rules-engine-decision.service.js';
import { AutomationGetRulesEngineDecisionsService } from './application/get/automation-get-rules-engine-decisions.service.js';
import { AutomationPaginateRulesEngineDecisionsService } from './application/paginate/automation-paginate-rules-engine-decisions.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineDecisionHandler } from './application/create/automation-create-rules-engine-decision.handler.js';
import { AutomationFindRulesEngineDecisionByIdHandler } from './application/find/automation-find-rules-engine-decision-by-id.handler.js';
import { AutomationFindRulesEngineDecisionHandler } from './application/find/automation-find-rules-engine-decision.handler.js';
import { AutomationGetRulesEngineDecisionsHandler } from './application/get/automation-get-rules-engine-decisions.handler.js';
import { AutomationPaginateRulesEngineDecisionsHandler } from './application/paginate/automation-paginate-rules-engine-decisions.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineDecisionService,
  AutomationFindRulesEngineDecisionByIdService,
  AutomationFindRulesEngineDecisionService,
  AutomationGetRulesEngineDecisionsService,
  AutomationPaginateRulesEngineDecisionsService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineDecisionHandler,
  AutomationFindRulesEngineDecisionByIdHandler,
  AutomationFindRulesEngineDecisionHandler,
  AutomationGetRulesEngineDecisionsHandler,
  AutomationPaginateRulesEngineDecisionsHandler,
};

export const AutomationRulesEngineDecisionHandlers = [
  AutomationCreateRulesEngineDecisionHandler,
  AutomationPaginateRulesEngineDecisionsHandler,
  AutomationGetRulesEngineDecisionsHandler,
  AutomationFindRulesEngineDecisionByIdHandler,
  AutomationFindRulesEngineDecisionHandler,
];

export const AutomationRulesEngineDecisionServices = [
  AutomationCreateRulesEngineDecisionService,
  AutomationPaginateRulesEngineDecisionsService,
  AutomationGetRulesEngineDecisionsService,
  AutomationFindRulesEngineDecisionService,
  AutomationFindRulesEngineDecisionByIdService,
];
