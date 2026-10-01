/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
 */
// 1 - export DTOs
export { AutomationCreateRulesEngineRuleDto } from './dto/automation-create-rules-engine-rule.dto.js';
export { AutomationRulesEngineRuleDto } from './dto/automation-rules-engine-rule.dto.js';
export { AutomationUpdateRulesEngineRuleByIdDto } from './dto/automation-update-rules-engine-rule-by-id.dto.js';
export { AutomationUpdateRulesEngineRulesDto } from './dto/automation-update-rules-engine-rules.dto.js';

// 2 - export controllers
export {
  AutomationCreateRulesEngineRuleController,
  AutomationDeleteRulesEngineRuleByIdController,
  AutomationFindRulesEngineRuleByIdController,
  AutomationFindRulesEngineRuleController,
  AutomationGetRulesEngineRulesController,
  AutomationPaginateRulesEngineRulesController,
  AutomationUpdateRulesEngineRuleByIdController,
};

// 3 - export resolvers
export {
  AutomationCreateRulesEngineRuleResolver,
  AutomationDeleteRulesEngineRuleByIdResolver,
  AutomationFindRulesEngineRuleByIdResolver,
  AutomationFindRulesEngineRuleResolver,
  AutomationGetRulesEngineRulesResolver,
  AutomationPaginateRulesEngineRulesResolver,
  AutomationUpdateRulesEngineRuleByIdResolver,
};

// 4 - import controllers
import { AutomationCreateRulesEngineRuleController } from './controllers/automation-create-rules-engine-rule.controller.js';
import { AutomationDeleteRulesEngineRuleByIdController } from './controllers/automation-delete-rules-engine-rule-by-id.controller.js';
import { AutomationFindRulesEngineRuleByIdController } from './controllers/automation-find-rules-engine-rule-by-id.controller.js';
import { AutomationFindRulesEngineRuleController } from './controllers/automation-find-rules-engine-rule.controller.js';
import { AutomationGetRulesEngineRulesController } from './controllers/automation-get-rules-engine-rules.controller.js';
import { AutomationPaginateRulesEngineRulesController } from './controllers/automation-paginate-rules-engine-rules.controller.js';
import { AutomationUpdateRulesEngineRuleByIdController } from './controllers/automation-update-rules-engine-rule-by-id.controller.js';

// 5 - import resolvers
import { AutomationCreateRulesEngineRuleResolver } from './resolvers/automation-create-rules-engine-rule.resolver.js';
import { AutomationDeleteRulesEngineRuleByIdResolver } from './resolvers/automation-delete-rules-engine-rule-by-id.resolver.js';
import { AutomationFindRulesEngineRuleByIdResolver } from './resolvers/automation-find-rules-engine-rule-by-id.resolver.js';
import { AutomationFindRulesEngineRuleResolver } from './resolvers/automation-find-rules-engine-rule.resolver.js';
import { AutomationGetRulesEngineRulesResolver } from './resolvers/automation-get-rules-engine-rules.resolver.js';
import { AutomationPaginateRulesEngineRulesResolver } from './resolvers/automation-paginate-rules-engine-rules.resolver.js';
import { AutomationUpdateRulesEngineRuleByIdResolver } from './resolvers/automation-update-rules-engine-rule-by-id.resolver.js';

export const AutomationRulesEngineRuleApiControllers = [
  AutomationCreateRulesEngineRuleController,
  AutomationPaginateRulesEngineRulesController,
  AutomationGetRulesEngineRulesController,
  AutomationFindRulesEngineRuleByIdController,
  AutomationFindRulesEngineRuleController,
  AutomationUpdateRulesEngineRuleByIdController,
  AutomationDeleteRulesEngineRuleByIdController,
];

export const AutomationRulesEngineRuleApiResolvers = [
  AutomationCreateRulesEngineRuleResolver,
  AutomationPaginateRulesEngineRulesResolver,
  AutomationGetRulesEngineRulesResolver,
  AutomationFindRulesEngineRuleByIdResolver,
  AutomationFindRulesEngineRuleResolver,
  AutomationUpdateRulesEngineRuleByIdResolver,
  AutomationDeleteRulesEngineRuleByIdResolver,
];
