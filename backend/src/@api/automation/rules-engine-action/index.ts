/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
// 1 - export DTOs
export { AutomationCreateRulesEngineActionDto } from './dto/automation-create-rules-engine-action.dto.js';
export { AutomationRulesEngineActionDto } from './dto/automation-rules-engine-action.dto.js';
export { AutomationUpdateRulesEngineActionByIdDto } from './dto/automation-update-rules-engine-action-by-id.dto.js';
export { AutomationUpdateRulesEngineActionsDto } from './dto/automation-update-rules-engine-actions.dto.js';

// 2 - export controllers
export {
  AutomationCreateRulesEngineActionController,
  AutomationDeleteRulesEngineActionByIdController,
  AutomationFindRulesEngineActionByIdController,
  AutomationFindRulesEngineActionController,
  AutomationGetRulesEngineActionsController,
  AutomationPaginateRulesEngineActionsController,
  AutomationUpdateRulesEngineActionByIdController,
};

// 3 - export resolvers
export {
  AutomationCreateRulesEngineActionResolver,
  AutomationDeleteRulesEngineActionByIdResolver,
  AutomationFindRulesEngineActionByIdResolver,
  AutomationFindRulesEngineActionResolver,
  AutomationGetRulesEngineActionsResolver,
  AutomationPaginateRulesEngineActionsResolver,
  AutomationUpdateRulesEngineActionByIdResolver,
};

// 4 - import controllers
import { AutomationCreateRulesEngineActionController } from './controllers/automation-create-rules-engine-action.controller.js';
import { AutomationDeleteRulesEngineActionByIdController } from './controllers/automation-delete-rules-engine-action-by-id.controller.js';
import { AutomationFindRulesEngineActionByIdController } from './controllers/automation-find-rules-engine-action-by-id.controller.js';
import { AutomationFindRulesEngineActionController } from './controllers/automation-find-rules-engine-action.controller.js';
import { AutomationGetRulesEngineActionsController } from './controllers/automation-get-rules-engine-actions.controller.js';
import { AutomationPaginateRulesEngineActionsController } from './controllers/automation-paginate-rules-engine-actions.controller.js';
import { AutomationUpdateRulesEngineActionByIdController } from './controllers/automation-update-rules-engine-action-by-id.controller.js';

// 5 - import resolvers
import { AutomationCreateRulesEngineActionResolver } from './resolvers/automation-create-rules-engine-action.resolver.js';
import { AutomationDeleteRulesEngineActionByIdResolver } from './resolvers/automation-delete-rules-engine-action-by-id.resolver.js';
import { AutomationFindRulesEngineActionByIdResolver } from './resolvers/automation-find-rules-engine-action-by-id.resolver.js';
import { AutomationFindRulesEngineActionResolver } from './resolvers/automation-find-rules-engine-action.resolver.js';
import { AutomationGetRulesEngineActionsResolver } from './resolvers/automation-get-rules-engine-actions.resolver.js';
import { AutomationPaginateRulesEngineActionsResolver } from './resolvers/automation-paginate-rules-engine-actions.resolver.js';
import { AutomationUpdateRulesEngineActionByIdResolver } from './resolvers/automation-update-rules-engine-action-by-id.resolver.js';

export const AutomationRulesEngineActionApiControllers = [
  AutomationCreateRulesEngineActionController,
  AutomationPaginateRulesEngineActionsController,
  AutomationGetRulesEngineActionsController,
  AutomationFindRulesEngineActionByIdController,
  AutomationFindRulesEngineActionController,
  AutomationUpdateRulesEngineActionByIdController,
  AutomationDeleteRulesEngineActionByIdController,
];

export const AutomationRulesEngineActionApiResolvers = [
  AutomationCreateRulesEngineActionResolver,
  AutomationPaginateRulesEngineActionsResolver,
  AutomationGetRulesEngineActionsResolver,
  AutomationFindRulesEngineActionByIdResolver,
  AutomationFindRulesEngineActionResolver,
  AutomationUpdateRulesEngineActionByIdResolver,
  AutomationDeleteRulesEngineActionByIdResolver,
];
