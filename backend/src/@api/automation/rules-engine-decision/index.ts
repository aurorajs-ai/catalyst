/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
// 1 - export DTOs
export { AutomationRulesEngineDecisionDto } from './dto/automation-rules-engine-decision.dto.js';
export { AutomationUpdateRulesEngineDecisionByIdDto } from './dto/automation-update-rules-engine-decision-by-id.dto.js';
export { AutomationUpdateRulesEngineDecisionsDto } from './dto/automation-update-rules-engine-decisions.dto.js';

// 2 - export controllers
export {
  AutomationFindRulesEngineDecisionByIdController,
  AutomationFindRulesEngineDecisionController,
  AutomationGetRulesEngineDecisionsController,
  AutomationPaginateRulesEngineDecisionsController,
};

// 3 - export resolvers
export {
  AutomationFindRulesEngineDecisionByIdResolver,
  AutomationFindRulesEngineDecisionResolver,
  AutomationGetRulesEngineDecisionsResolver,
  AutomationPaginateRulesEngineDecisionsResolver,
};

// 4 - import controllers
import { AutomationFindRulesEngineDecisionByIdController } from './controllers/automation-find-rules-engine-decision-by-id.controller.js';
import { AutomationFindRulesEngineDecisionController } from './controllers/automation-find-rules-engine-decision.controller.js';
import { AutomationGetRulesEngineDecisionsController } from './controllers/automation-get-rules-engine-decisions.controller.js';
import { AutomationPaginateRulesEngineDecisionsController } from './controllers/automation-paginate-rules-engine-decisions.controller.js';

// 5 - import resolvers
import { AutomationFindRulesEngineDecisionByIdResolver } from './resolvers/automation-find-rules-engine-decision-by-id.resolver.js';
import { AutomationFindRulesEngineDecisionResolver } from './resolvers/automation-find-rules-engine-decision.resolver.js';
import { AutomationGetRulesEngineDecisionsResolver } from './resolvers/automation-get-rules-engine-decisions.resolver.js';
import { AutomationPaginateRulesEngineDecisionsResolver } from './resolvers/automation-paginate-rules-engine-decisions.resolver.js';

export const AutomationRulesEngineDecisionApiControllers = [
  AutomationPaginateRulesEngineDecisionsController,
  AutomationGetRulesEngineDecisionsController,
  AutomationFindRulesEngineDecisionByIdController,
  AutomationFindRulesEngineDecisionController,
];

export const AutomationRulesEngineDecisionApiResolvers = [
  AutomationPaginateRulesEngineDecisionsResolver,
  AutomationGetRulesEngineDecisionsResolver,
  AutomationFindRulesEngineDecisionByIdResolver,
  AutomationFindRulesEngineDecisionResolver,
];
