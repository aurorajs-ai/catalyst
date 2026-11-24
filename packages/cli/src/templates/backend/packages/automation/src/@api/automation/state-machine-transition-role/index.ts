/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
// 1 - export DTOs
export { AutomationCreateStateMachineTransitionRoleDto } from './dto/automation-create-state-machine-transition-role.dto.js';
export { AutomationStateMachineTransitionRoleDto } from './dto/automation-state-machine-transition-role.dto.js';
export { AutomationUpdateStateMachineTransitionRoleByIdDto } from './dto/automation-update-state-machine-transition-role-by-id.dto.js';
export { AutomationUpdateStateMachineTransitionRolesDto } from './dto/automation-update-state-machine-transition-roles.dto.js';

// 2 - export controllers
export {
  AutomationCreateStateMachineTransitionRoleController,
  AutomationCreateStateMachineTransitionRolesController,
  AutomationDeleteStateMachineTransitionRoleByIdController,
  AutomationDeleteStateMachineTransitionRolesController,
  AutomationFindStateMachineTransitionRoleByIdController,
  AutomationFindStateMachineTransitionRoleController,
  AutomationGetStateMachineTransitionRolesController,
  AutomationPaginateStateMachineTransitionRolesController,
  AutomationUpdateStateMachineTransitionRoleByIdController,
  AutomationUpdateStateMachineTransitionRolesController,
};

// 3 - export resolvers
export {
  AutomationCreateStateMachineTransitionRoleResolver,
  AutomationCreateStateMachineTransitionRolesResolver,
  AutomationDeleteStateMachineTransitionRoleByIdResolver,
  AutomationDeleteStateMachineTransitionRolesResolver,
  AutomationFindStateMachineTransitionRoleByIdResolver,
  AutomationFindStateMachineTransitionRoleResolver,
  AutomationGetStateMachineTransitionRolesResolver,
  AutomationPaginateStateMachineTransitionRolesResolver,
  AutomationUpdateStateMachineTransitionRoleByIdResolver,
  AutomationUpdateStateMachineTransitionRolesResolver,
};

// 4 - import controllers
import { AutomationCreateStateMachineTransitionRoleController } from './controllers/automation-create-state-machine-transition-role.controller.js';
import { AutomationCreateStateMachineTransitionRolesController } from './controllers/automation-create-state-machine-transition-roles.controller.js';
import { AutomationDeleteStateMachineTransitionRoleByIdController } from './controllers/automation-delete-state-machine-transition-role-by-id.controller.js';
import { AutomationDeleteStateMachineTransitionRolesController } from './controllers/automation-delete-state-machine-transition-roles.controller.js';
import { AutomationFindStateMachineTransitionRoleByIdController } from './controllers/automation-find-state-machine-transition-role-by-id.controller.js';
import { AutomationFindStateMachineTransitionRoleController } from './controllers/automation-find-state-machine-transition-role.controller.js';
import { AutomationGetStateMachineTransitionRolesController } from './controllers/automation-get-state-machine-transition-roles.controller.js';
import { AutomationPaginateStateMachineTransitionRolesController } from './controllers/automation-paginate-state-machine-transition-roles.controller.js';
import { AutomationUpdateStateMachineTransitionRoleByIdController } from './controllers/automation-update-state-machine-transition-role-by-id.controller.js';
import { AutomationUpdateStateMachineTransitionRolesController } from './controllers/automation-update-state-machine-transition-roles.controller.js';

// 5 - import resolvers
import { AutomationCreateStateMachineTransitionRoleResolver } from './resolvers/automation-create-state-machine-transition-role.resolver.js';
import { AutomationCreateStateMachineTransitionRolesResolver } from './resolvers/automation-create-state-machine-transition-roles.resolver.js';
import { AutomationDeleteStateMachineTransitionRoleByIdResolver } from './resolvers/automation-delete-state-machine-transition-role-by-id.resolver.js';
import { AutomationDeleteStateMachineTransitionRolesResolver } from './resolvers/automation-delete-state-machine-transition-roles.resolver.js';
import { AutomationFindStateMachineTransitionRoleByIdResolver } from './resolvers/automation-find-state-machine-transition-role-by-id.resolver.js';
import { AutomationFindStateMachineTransitionRoleResolver } from './resolvers/automation-find-state-machine-transition-role.resolver.js';
import { AutomationGetStateMachineTransitionRolesResolver } from './resolvers/automation-get-state-machine-transition-roles.resolver.js';
import { AutomationPaginateStateMachineTransitionRolesResolver } from './resolvers/automation-paginate-state-machine-transition-roles.resolver.js';
import { AutomationUpdateStateMachineTransitionRoleByIdResolver } from './resolvers/automation-update-state-machine-transition-role-by-id.resolver.js';
import { AutomationUpdateStateMachineTransitionRolesResolver } from './resolvers/automation-update-state-machine-transition-roles.resolver.js';

export const AutomationStateMachineTransitionRoleApiControllers = [
  AutomationCreateStateMachineTransitionRoleController,
  AutomationCreateStateMachineTransitionRolesController,
  AutomationPaginateStateMachineTransitionRolesController,
  AutomationGetStateMachineTransitionRolesController,
  AutomationFindStateMachineTransitionRoleByIdController,
  AutomationFindStateMachineTransitionRoleController,
  AutomationUpdateStateMachineTransitionRoleByIdController,
  AutomationUpdateStateMachineTransitionRolesController,
  AutomationDeleteStateMachineTransitionRoleByIdController,
  AutomationDeleteStateMachineTransitionRolesController,
];

export const AutomationStateMachineTransitionRoleApiResolvers = [
  AutomationCreateStateMachineTransitionRoleResolver,
  AutomationCreateStateMachineTransitionRolesResolver,
  AutomationPaginateStateMachineTransitionRolesResolver,
  AutomationGetStateMachineTransitionRolesResolver,
  AutomationFindStateMachineTransitionRoleByIdResolver,
  AutomationFindStateMachineTransitionRoleResolver,
  AutomationUpdateStateMachineTransitionRoleByIdResolver,
  AutomationUpdateStateMachineTransitionRolesResolver,
  AutomationDeleteStateMachineTransitionRoleByIdResolver,
  AutomationDeleteStateMachineTransitionRolesResolver,
];
