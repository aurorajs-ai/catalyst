/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
// 1 - export DTOs
export { AutomationRulesEngineRuleDto } from './dto/automation-rules-engine-rule.dto.js';
export { AutomationUpdateRulesEngineRuleByIdDto } from './dto/automation-update-rules-engine-rule-by-id.dto.js';
export { AutomationUpdateRulesEngineRulesDto } from './dto/automation-update-rules-engine-rules.dto.js';

// 2 - export controllers
export {
  AutomationFindRulesEngineRuleByIdController,
  AutomationFindRulesEngineRuleController,
  AutomationGetRulesEngineRulesController,
  AutomationPaginateRulesEngineRulesController,
};

// 3 - export resolvers
export {
  AutomationFindRulesEngineRuleByIdResolver,
  AutomationFindRulesEngineRuleResolver,
  AutomationGetRulesEngineRulesResolver,
  AutomationPaginateRulesEngineRulesResolver,
};

// 4 - import controllers
import { AutomationFindRulesEngineRuleByIdController } from './controllers/automation-find-rules-engine-rule-by-id.controller.js';
import { AutomationFindRulesEngineRuleController } from './controllers/automation-find-rules-engine-rule.controller.js';
import { AutomationGetRulesEngineRulesController } from './controllers/automation-get-rules-engine-rules.controller.js';
import { AutomationPaginateRulesEngineRulesController } from './controllers/automation-paginate-rules-engine-rules.controller.js';

// 5 - import resolvers
import { AutomationFindRulesEngineRuleByIdResolver } from './resolvers/automation-find-rules-engine-rule-by-id.resolver.js';
import { AutomationFindRulesEngineRuleResolver } from './resolvers/automation-find-rules-engine-rule.resolver.js';
import { AutomationGetRulesEngineRulesResolver } from './resolvers/automation-get-rules-engine-rules.resolver.js';
import { AutomationPaginateRulesEngineRulesResolver } from './resolvers/automation-paginate-rules-engine-rules.resolver.js';

export const AutomationRulesEngineRuleApiControllers = [
  AutomationPaginateRulesEngineRulesController,
  AutomationGetRulesEngineRulesController,
  AutomationFindRulesEngineRuleByIdController,
  AutomationFindRulesEngineRuleController,
];

export const AutomationRulesEngineRuleApiResolvers = [
  AutomationPaginateRulesEngineRulesResolver,
  AutomationGetRulesEngineRulesResolver,
  AutomationFindRulesEngineRuleByIdResolver,
  AutomationFindRulesEngineRuleResolver,
];
