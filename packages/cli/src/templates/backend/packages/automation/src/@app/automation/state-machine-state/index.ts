/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  AutomationCreateStateMachineStatePayload,
  AutomationUpdateStateMachineStateByIdPayload,
  AutomationUpdateStateMachineStatesPayload,
} from './application/automation-state-machine-state.payload-types.js';
export { AutomationDrizzleStateMachineStateRepository } from './infrastructure/drizzle/automation-drizzle-state-machine-state.repository.js';
export { automationStateMachineStateTable } from './infrastructure/drizzle/automation-drizzle-state-machine-state.schema.js';

// 3 - import services
import { AutomationCreateStateMachineStateService } from './application/create/automation-create-state-machine-state.service.js';
import { AutomationDeleteStateMachineStateByIdService } from './application/delete/automation-delete-state-machine-state-by-id.service.js';
import { AutomationFindStateMachineStateByIdService } from './application/find/automation-find-state-machine-state-by-id.service.js';
import { AutomationFindStateMachineStateService } from './application/find/automation-find-state-machine-state.service.js';
import { AutomationGetStateMachineStatesService } from './application/get/automation-get-state-machine-states.service.js';
import { AutomationPaginateStateMachineStatesService } from './application/paginate/automation-paginate-state-machine-states.service.js';
import { AutomationUpdateStateMachineStateByIdService } from './application/update/automation-update-state-machine-state-by-id.service.js';

// 4 - import handlers
import { AutomationCreateStateMachineStateHandler } from './application/create/automation-create-state-machine-state.handler.js';
import { AutomationDeleteStateMachineStateByIdHandler } from './application/delete/automation-delete-state-machine-state-by-id.handler.js';
import { AutomationFindStateMachineStateByIdHandler } from './application/find/automation-find-state-machine-state-by-id.handler.js';
import { AutomationFindStateMachineStateHandler } from './application/find/automation-find-state-machine-state.handler.js';
import { AutomationGetStateMachineStatesHandler } from './application/get/automation-get-state-machine-states.handler.js';
import { AutomationPaginateStateMachineStatesHandler } from './application/paginate/automation-paginate-state-machine-states.handler.js';
import { AutomationUpdateStateMachineStateByIdHandler } from './application/update/automation-update-state-machine-state-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateStateMachineStateService,
  AutomationDeleteStateMachineStateByIdService,
  AutomationFindStateMachineStateByIdService,
  AutomationFindStateMachineStateService,
  AutomationGetStateMachineStatesService,
  AutomationPaginateStateMachineStatesService,
  AutomationUpdateStateMachineStateByIdService,
};

// 6 - export handlers
export {
  AutomationCreateStateMachineStateHandler,
  AutomationDeleteStateMachineStateByIdHandler,
  AutomationFindStateMachineStateByIdHandler,
  AutomationFindStateMachineStateHandler,
  AutomationGetStateMachineStatesHandler,
  AutomationPaginateStateMachineStatesHandler,
  AutomationUpdateStateMachineStateByIdHandler,
};

export const AutomationStateMachineStateHandlers = [
  AutomationCreateStateMachineStateHandler,
  AutomationPaginateStateMachineStatesHandler,
  AutomationGetStateMachineStatesHandler,
  AutomationFindStateMachineStateByIdHandler,
  AutomationFindStateMachineStateHandler,
  AutomationUpdateStateMachineStateByIdHandler,
  AutomationDeleteStateMachineStateByIdHandler,
];

export const AutomationStateMachineStateServices = [
  AutomationCreateStateMachineStateService,
  AutomationPaginateStateMachineStatesService,
  AutomationGetStateMachineStatesService,
  AutomationFindStateMachineStateService,
  AutomationFindStateMachineStateByIdService,
  AutomationUpdateStateMachineStateByIdService,
  AutomationDeleteStateMachineStateByIdService,
];
