/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
// 1 - export DTOs
export { AutomationRulesEngineActionDto } from './dto/automation-rules-engine-action.dto.js';
export { AutomationUpdateRulesEngineActionByIdDto } from './dto/automation-update-rules-engine-action-by-id.dto.js';
export { AutomationUpdateRulesEngineActionsDto } from './dto/automation-update-rules-engine-actions.dto.js';

// 2 - export controllers
export {
  AutomationFindRulesEngineActionByIdController,
  AutomationFindRulesEngineActionController,
  AutomationGetRulesEngineActionsController,
  AutomationPaginateRulesEngineActionsController,
};

// 3 - export resolvers
export {
  AutomationFindRulesEngineActionByIdResolver,
  AutomationFindRulesEngineActionResolver,
  AutomationGetRulesEngineActionsResolver,
  AutomationPaginateRulesEngineActionsResolver,
};

// 4 - import controllers
import { AutomationFindRulesEngineActionByIdController } from './controllers/automation-find-rules-engine-action-by-id.controller.js';
import { AutomationFindRulesEngineActionController } from './controllers/automation-find-rules-engine-action.controller.js';
import { AutomationGetRulesEngineActionsController } from './controllers/automation-get-rules-engine-actions.controller.js';
import { AutomationPaginateRulesEngineActionsController } from './controllers/automation-paginate-rules-engine-actions.controller.js';

// 5 - import resolvers
import { AutomationFindRulesEngineActionByIdResolver } from './resolvers/automation-find-rules-engine-action-by-id.resolver.js';
import { AutomationFindRulesEngineActionResolver } from './resolvers/automation-find-rules-engine-action.resolver.js';
import { AutomationGetRulesEngineActionsResolver } from './resolvers/automation-get-rules-engine-actions.resolver.js';
import { AutomationPaginateRulesEngineActionsResolver } from './resolvers/automation-paginate-rules-engine-actions.resolver.js';

export const AutomationRulesEngineActionApiControllers = [
  AutomationPaginateRulesEngineActionsController,
  AutomationGetRulesEngineActionsController,
  AutomationFindRulesEngineActionByIdController,
  AutomationFindRulesEngineActionController,
];

export const AutomationRulesEngineActionApiResolvers = [
  AutomationPaginateRulesEngineActionsResolver,
  AutomationGetRulesEngineActionsResolver,
  AutomationFindRulesEngineActionByIdResolver,
  AutomationFindRulesEngineActionResolver,
];
