/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleStateMachineTransitionRoleRepository } from './infrastructure/drizzle/automation-drizzle-state-machine-transition-role.repository.js';
export { automationStateMachineTransitionRoleTable } from './infrastructure/drizzle/automation-drizzle-state-machine-transition-role.schema.js';

// 3 - import services
import { AutomationCreateStateMachineTransitionRoleService } from './application/create/automation-create-state-machine-transition-role.service.js';
import { AutomationCreateStateMachineTransitionRolesService } from './application/create/automation-create-state-machine-transition-roles.service.js';
import { AutomationDeleteStateMachineTransitionRoleByIdService } from './application/delete/automation-delete-state-machine-transition-role-by-id.service.js';
import { AutomationDeleteStateMachineTransitionRolesService } from './application/delete/automation-delete-state-machine-transition-roles.service.js';
import { AutomationFindStateMachineTransitionRoleByIdService } from './application/find/automation-find-state-machine-transition-role-by-id.service.js';
import { AutomationFindStateMachineTransitionRoleService } from './application/find/automation-find-state-machine-transition-role.service.js';
import { AutomationGetStateMachineTransitionRolesService } from './application/get/automation-get-state-machine-transition-roles.service.js';
import { AutomationPaginateStateMachineTransitionRolesService } from './application/paginate/automation-paginate-state-machine-transition-roles.service.js';
import { AutomationUpdateStateMachineTransitionRoleByIdService } from './application/update/automation-update-state-machine-transition-role-by-id.service.js';
import { AutomationUpdateStateMachineTransitionRolesService } from './application/update/automation-update-state-machine-transition-roles.service.js';

// 4 - import handlers
import { AutomationCreateStateMachineTransitionRoleHandler } from './application/create/automation-create-state-machine-transition-role.handler.js';
import { AutomationCreateStateMachineTransitionRolesHandler } from './application/create/automation-create-state-machine-transition-roles.handler.js';
import { AutomationDeleteStateMachineTransitionRoleByIdHandler } from './application/delete/automation-delete-state-machine-transition-role-by-id.handler.js';
import { AutomationDeleteStateMachineTransitionRolesHandler } from './application/delete/automation-delete-state-machine-transition-roles.handler.js';
import { AutomationFindStateMachineTransitionRoleByIdHandler } from './application/find/automation-find-state-machine-transition-role-by-id.handler.js';
import { AutomationFindStateMachineTransitionRoleHandler } from './application/find/automation-find-state-machine-transition-role.handler.js';
import { AutomationGetStateMachineTransitionRolesHandler } from './application/get/automation-get-state-machine-transition-roles.handler.js';
import { AutomationPaginateStateMachineTransitionRolesHandler } from './application/paginate/automation-paginate-state-machine-transition-roles.handler.js';
import { AutomationUpdateStateMachineTransitionRoleByIdHandler } from './application/update/automation-update-state-machine-transition-role-by-id.handler.js';
import { AutomationUpdateStateMachineTransitionRolesHandler } from './application/update/automation-update-state-machine-transition-roles.handler.js';

// 5 - export services
export {
  AutomationCreateStateMachineTransitionRoleService,
  AutomationCreateStateMachineTransitionRolesService,
  AutomationDeleteStateMachineTransitionRoleByIdService,
  AutomationDeleteStateMachineTransitionRolesService,
  AutomationFindStateMachineTransitionRoleByIdService,
  AutomationFindStateMachineTransitionRoleService,
  AutomationGetStateMachineTransitionRolesService,
  AutomationPaginateStateMachineTransitionRolesService,
  AutomationUpdateStateMachineTransitionRoleByIdService,
  AutomationUpdateStateMachineTransitionRolesService,
};

// 6 - export handlers
export {
  AutomationCreateStateMachineTransitionRoleHandler,
  AutomationCreateStateMachineTransitionRolesHandler,
  AutomationDeleteStateMachineTransitionRoleByIdHandler,
  AutomationDeleteStateMachineTransitionRolesHandler,
  AutomationFindStateMachineTransitionRoleByIdHandler,
  AutomationFindStateMachineTransitionRoleHandler,
  AutomationGetStateMachineTransitionRolesHandler,
  AutomationPaginateStateMachineTransitionRolesHandler,
  AutomationUpdateStateMachineTransitionRoleByIdHandler,
  AutomationUpdateStateMachineTransitionRolesHandler,
};

export const AutomationStateMachineTransitionRoleHandlers = [
  AutomationCreateStateMachineTransitionRoleHandler,
  AutomationCreateStateMachineTransitionRolesHandler,
  AutomationPaginateStateMachineTransitionRolesHandler,
  AutomationGetStateMachineTransitionRolesHandler,
  AutomationFindStateMachineTransitionRoleByIdHandler,
  AutomationFindStateMachineTransitionRoleHandler,
  AutomationUpdateStateMachineTransitionRoleByIdHandler,
  AutomationUpdateStateMachineTransitionRolesHandler,
  AutomationDeleteStateMachineTransitionRoleByIdHandler,
  AutomationDeleteStateMachineTransitionRolesHandler,
];

export const AutomationStateMachineTransitionRoleServices = [
  AutomationCreateStateMachineTransitionRoleService,
  AutomationCreateStateMachineTransitionRolesService,
  AutomationPaginateStateMachineTransitionRolesService,
  AutomationGetStateMachineTransitionRolesService,
  AutomationFindStateMachineTransitionRoleService,
  AutomationFindStateMachineTransitionRoleByIdService,
  AutomationUpdateStateMachineTransitionRoleByIdService,
  AutomationUpdateStateMachineTransitionRolesService,
  AutomationDeleteStateMachineTransitionRoleByIdService,
  AutomationDeleteStateMachineTransitionRolesService,
];
