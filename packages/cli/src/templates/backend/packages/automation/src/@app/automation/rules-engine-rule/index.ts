/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleRulesEngineRuleRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-rule.repository.js';
export { automationRulesEngineRuleTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-rule.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineRuleService } from './application/create/automation-create-rules-engine-rule.service.js';
import { AutomationDeleteRulesEngineRuleByIdService } from './application/delete/automation-delete-rules-engine-rule-by-id.service.js';
import { AutomationFindRulesEngineRuleByIdService } from './application/find/automation-find-rules-engine-rule-by-id.service.js';
import { AutomationFindRulesEngineRuleService } from './application/find/automation-find-rules-engine-rule.service.js';
import { AutomationGetRulesEngineRulesService } from './application/get/automation-get-rules-engine-rules.service.js';
import { AutomationPaginateRulesEngineRulesService } from './application/paginate/automation-paginate-rules-engine-rules.service.js';
import { AutomationUpdateRulesEngineRuleByIdService } from './application/update/automation-update-rules-engine-rule-by-id.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineRuleHandler } from './application/create/automation-create-rules-engine-rule.handler.js';
import { AutomationDeleteRulesEngineRuleByIdHandler } from './application/delete/automation-delete-rules-engine-rule-by-id.handler.js';
import { AutomationFindRulesEngineRuleByIdHandler } from './application/find/automation-find-rules-engine-rule-by-id.handler.js';
import { AutomationFindRulesEngineRuleHandler } from './application/find/automation-find-rules-engine-rule.handler.js';
import { AutomationGetRulesEngineRulesHandler } from './application/get/automation-get-rules-engine-rules.handler.js';
import { AutomationPaginateRulesEngineRulesHandler } from './application/paginate/automation-paginate-rules-engine-rules.handler.js';
import { AutomationUpdateRulesEngineRuleByIdHandler } from './application/update/automation-update-rules-engine-rule-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineRuleService,
  AutomationDeleteRulesEngineRuleByIdService,
  AutomationFindRulesEngineRuleByIdService,
  AutomationFindRulesEngineRuleService,
  AutomationGetRulesEngineRulesService,
  AutomationPaginateRulesEngineRulesService,
  AutomationUpdateRulesEngineRuleByIdService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineRuleHandler,
  AutomationDeleteRulesEngineRuleByIdHandler,
  AutomationFindRulesEngineRuleByIdHandler,
  AutomationFindRulesEngineRuleHandler,
  AutomationGetRulesEngineRulesHandler,
  AutomationPaginateRulesEngineRulesHandler,
  AutomationUpdateRulesEngineRuleByIdHandler,
};

export const AutomationRulesEngineRuleHandlers = [
  AutomationCreateRulesEngineRuleHandler,
  AutomationPaginateRulesEngineRulesHandler,
  AutomationGetRulesEngineRulesHandler,
  AutomationFindRulesEngineRuleByIdHandler,
  AutomationFindRulesEngineRuleHandler,
  AutomationUpdateRulesEngineRuleByIdHandler,
  AutomationDeleteRulesEngineRuleByIdHandler,
];

export const AutomationRulesEngineRuleServices = [
  AutomationCreateRulesEngineRuleService,
  AutomationPaginateRulesEngineRulesService,
  AutomationGetRulesEngineRulesService,
  AutomationFindRulesEngineRuleService,
  AutomationFindRulesEngineRuleByIdService,
  AutomationUpdateRulesEngineRuleByIdService,
  AutomationDeleteRulesEngineRuleByIdService,
];
