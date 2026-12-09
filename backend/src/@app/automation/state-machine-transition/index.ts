/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleStateMachineTransitionRepository } from './infrastructure/drizzle/automation-drizzle-state-machine-transition.repository.js';
export { automationStateMachineTransitionTable } from './infrastructure/drizzle/automation-drizzle-state-machine-transition.schema.js';

// 3 - import services
import { AutomationCreateStateMachineTransitionService } from './application/create/automation-create-state-machine-transition.service.js';
import { AutomationDeleteStateMachineTransitionByIdService } from './application/delete/automation-delete-state-machine-transition-by-id.service.js';
import { AutomationFindStateMachineTransitionByIdService } from './application/find/automation-find-state-machine-transition-by-id.service.js';
import { AutomationFindStateMachineTransitionService } from './application/find/automation-find-state-machine-transition.service.js';
import { AutomationGetStateMachineTransitionsService } from './application/get/automation-get-state-machine-transitions.service.js';
import { AutomationPaginateStateMachineTransitionsService } from './application/paginate/automation-paginate-state-machine-transitions.service.js';
import { AutomationUpdateStateMachineTransitionByIdService } from './application/update/automation-update-state-machine-transition-by-id.service.js';

// 4 - import handlers
import { AutomationCreateStateMachineTransitionHandler } from './application/create/automation-create-state-machine-transition.handler.js';
import { AutomationDeleteStateMachineTransitionByIdHandler } from './application/delete/automation-delete-state-machine-transition-by-id.handler.js';
import { AutomationFindStateMachineTransitionByIdHandler } from './application/find/automation-find-state-machine-transition-by-id.handler.js';
import { AutomationFindStateMachineTransitionHandler } from './application/find/automation-find-state-machine-transition.handler.js';
import { AutomationGetStateMachineTransitionsHandler } from './application/get/automation-get-state-machine-transitions.handler.js';
import { AutomationPaginateStateMachineTransitionsHandler } from './application/paginate/automation-paginate-state-machine-transitions.handler.js';
import { AutomationUpdateStateMachineTransitionByIdHandler } from './application/update/automation-update-state-machine-transition-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateStateMachineTransitionService,
  AutomationDeleteStateMachineTransitionByIdService,
  AutomationFindStateMachineTransitionByIdService,
  AutomationFindStateMachineTransitionService,
  AutomationGetStateMachineTransitionsService,
  AutomationPaginateStateMachineTransitionsService,
  AutomationUpdateStateMachineTransitionByIdService,
};

// 6 - export handlers
export {
  AutomationCreateStateMachineTransitionHandler,
  AutomationDeleteStateMachineTransitionByIdHandler,
  AutomationFindStateMachineTransitionByIdHandler,
  AutomationFindStateMachineTransitionHandler,
  AutomationGetStateMachineTransitionsHandler,
  AutomationPaginateStateMachineTransitionsHandler,
  AutomationUpdateStateMachineTransitionByIdHandler,
};

export const AutomationStateMachineTransitionHandlers = [
  AutomationCreateStateMachineTransitionHandler,
  AutomationPaginateStateMachineTransitionsHandler,
  AutomationGetStateMachineTransitionsHandler,
  AutomationFindStateMachineTransitionByIdHandler,
  AutomationFindStateMachineTransitionHandler,
  AutomationUpdateStateMachineTransitionByIdHandler,
  AutomationDeleteStateMachineTransitionByIdHandler,
];

export const AutomationStateMachineTransitionServices = [
  AutomationCreateStateMachineTransitionService,
  AutomationPaginateStateMachineTransitionsService,
  AutomationGetStateMachineTransitionsService,
  AutomationFindStateMachineTransitionService,
  AutomationFindStateMachineTransitionByIdService,
  AutomationUpdateStateMachineTransitionByIdService,
  AutomationDeleteStateMachineTransitionByIdService,
];
