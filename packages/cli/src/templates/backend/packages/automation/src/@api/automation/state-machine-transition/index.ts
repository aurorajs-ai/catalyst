/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
// 1 - export DTOs
export { AutomationCreateStateMachineTransitionDto } from './dto/automation-create-state-machine-transition.dto.js';
export { AutomationStateMachineTransitionDto } from './dto/automation-state-machine-transition.dto.js';
export { AutomationUpdateStateMachineTransitionByIdDto } from './dto/automation-update-state-machine-transition-by-id.dto.js';
export { AutomationUpdateStateMachineTransitionsDto } from './dto/automation-update-state-machine-transitions.dto.js';

// 2 - export controllers
export {
  AutomationCreateStateMachineTransitionController,
  AutomationDeleteStateMachineTransitionByIdController,
  AutomationFindStateMachineTransitionByIdController,
  AutomationFindStateMachineTransitionController,
  AutomationGetStateMachineTransitionsController,
  AutomationPaginateStateMachineTransitionsController,
  AutomationUpdateStateMachineTransitionByIdController,
};

// 3 - export resolvers
export {
  AutomationCreateStateMachineTransitionResolver,
  AutomationDeleteStateMachineTransitionByIdResolver,
  AutomationFindStateMachineTransitionByIdResolver,
  AutomationFindStateMachineTransitionResolver,
  AutomationGetStateMachineTransitionsResolver,
  AutomationPaginateStateMachineTransitionsResolver,
  AutomationUpdateStateMachineTransitionByIdResolver,
};

// 4 - import controllers
import { AutomationCreateStateMachineTransitionController } from './controllers/automation-create-state-machine-transition.controller.js';
import { AutomationDeleteStateMachineTransitionByIdController } from './controllers/automation-delete-state-machine-transition-by-id.controller.js';
import { AutomationFindStateMachineTransitionByIdController } from './controllers/automation-find-state-machine-transition-by-id.controller.js';
import { AutomationFindStateMachineTransitionController } from './controllers/automation-find-state-machine-transition.controller.js';
import { AutomationGetStateMachineTransitionsController } from './controllers/automation-get-state-machine-transitions.controller.js';
import { AutomationPaginateStateMachineTransitionsController } from './controllers/automation-paginate-state-machine-transitions.controller.js';
import { AutomationUpdateStateMachineTransitionByIdController } from './controllers/automation-update-state-machine-transition-by-id.controller.js';

// 5 - import resolvers
import { AutomationCreateStateMachineTransitionResolver } from './resolvers/automation-create-state-machine-transition.resolver.js';
import { AutomationDeleteStateMachineTransitionByIdResolver } from './resolvers/automation-delete-state-machine-transition-by-id.resolver.js';
import { AutomationFindStateMachineTransitionByIdResolver } from './resolvers/automation-find-state-machine-transition-by-id.resolver.js';
import { AutomationFindStateMachineTransitionResolver } from './resolvers/automation-find-state-machine-transition.resolver.js';
import { AutomationGetStateMachineTransitionsResolver } from './resolvers/automation-get-state-machine-transitions.resolver.js';
import { AutomationPaginateStateMachineTransitionsResolver } from './resolvers/automation-paginate-state-machine-transitions.resolver.js';
import { AutomationUpdateStateMachineTransitionByIdResolver } from './resolvers/automation-update-state-machine-transition-by-id.resolver.js';

export const AutomationStateMachineTransitionApiControllers = [
  AutomationCreateStateMachineTransitionController,
  AutomationPaginateStateMachineTransitionsController,
  AutomationGetStateMachineTransitionsController,
  AutomationFindStateMachineTransitionByIdController,
  AutomationFindStateMachineTransitionController,
  AutomationUpdateStateMachineTransitionByIdController,
  AutomationDeleteStateMachineTransitionByIdController,
];

export const AutomationStateMachineTransitionApiResolvers = [
  AutomationCreateStateMachineTransitionResolver,
  AutomationPaginateStateMachineTransitionsResolver,
  AutomationGetStateMachineTransitionsResolver,
  AutomationFindStateMachineTransitionByIdResolver,
  AutomationFindStateMachineTransitionResolver,
  AutomationUpdateStateMachineTransitionByIdResolver,
  AutomationDeleteStateMachineTransitionByIdResolver,
];
