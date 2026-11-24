/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
// 1 - export DTOs
export { AutomationCreateStateMachineStateDto } from './dto/automation-create-state-machine-state.dto.js';
export { AutomationStateMachineStateDto } from './dto/automation-state-machine-state.dto.js';
export { AutomationUpdateStateMachineStateByIdDto } from './dto/automation-update-state-machine-state-by-id.dto.js';
export { AutomationUpdateStateMachineStatesDto } from './dto/automation-update-state-machine-states.dto.js';

// 2 - export controllers
export {
  AutomationCreateStateMachineStateController,
  AutomationDeleteStateMachineStateByIdController,
  AutomationFindStateMachineStateByIdController,
  AutomationFindStateMachineStateController,
  AutomationGetStateMachineStatesController,
  AutomationPaginateStateMachineStatesController,
  AutomationUpdateStateMachineStateByIdController,
};

// 3 - export resolvers
export {
  AutomationCreateStateMachineStateResolver,
  AutomationDeleteStateMachineStateByIdResolver,
  AutomationFindStateMachineStateByIdResolver,
  AutomationFindStateMachineStateResolver,
  AutomationGetStateMachineStatesResolver,
  AutomationPaginateStateMachineStatesResolver,
  AutomationUpdateStateMachineStateByIdResolver,
};

// 4 - import controllers
import { AutomationCreateStateMachineStateController } from './controllers/automation-create-state-machine-state.controller.js';
import { AutomationDeleteStateMachineStateByIdController } from './controllers/automation-delete-state-machine-state-by-id.controller.js';
import { AutomationFindStateMachineStateByIdController } from './controllers/automation-find-state-machine-state-by-id.controller.js';
import { AutomationFindStateMachineStateController } from './controllers/automation-find-state-machine-state.controller.js';
import { AutomationGetStateMachineStatesController } from './controllers/automation-get-state-machine-states.controller.js';
import { AutomationPaginateStateMachineStatesController } from './controllers/automation-paginate-state-machine-states.controller.js';
import { AutomationUpdateStateMachineStateByIdController } from './controllers/automation-update-state-machine-state-by-id.controller.js';

// 5 - import resolvers
import { AutomationCreateStateMachineStateResolver } from './resolvers/automation-create-state-machine-state.resolver.js';
import { AutomationDeleteStateMachineStateByIdResolver } from './resolvers/automation-delete-state-machine-state-by-id.resolver.js';
import { AutomationFindStateMachineStateByIdResolver } from './resolvers/automation-find-state-machine-state-by-id.resolver.js';
import { AutomationFindStateMachineStateResolver } from './resolvers/automation-find-state-machine-state.resolver.js';
import { AutomationGetStateMachineStatesResolver } from './resolvers/automation-get-state-machine-states.resolver.js';
import { AutomationPaginateStateMachineStatesResolver } from './resolvers/automation-paginate-state-machine-states.resolver.js';
import { AutomationUpdateStateMachineStateByIdResolver } from './resolvers/automation-update-state-machine-state-by-id.resolver.js';

export const AutomationStateMachineStateApiControllers = [
  AutomationCreateStateMachineStateController,
  AutomationPaginateStateMachineStatesController,
  AutomationGetStateMachineStatesController,
  AutomationFindStateMachineStateByIdController,
  AutomationFindStateMachineStateController,
  AutomationUpdateStateMachineStateByIdController,
  AutomationDeleteStateMachineStateByIdController,
];

export const AutomationStateMachineStateApiResolvers = [
  AutomationCreateStateMachineStateResolver,
  AutomationPaginateStateMachineStatesResolver,
  AutomationGetStateMachineStatesResolver,
  AutomationFindStateMachineStateByIdResolver,
  AutomationFindStateMachineStateResolver,
  AutomationUpdateStateMachineStateByIdResolver,
  AutomationDeleteStateMachineStateByIdResolver,
];
