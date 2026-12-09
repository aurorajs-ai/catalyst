/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleStateMachineMachineRepository } from './infrastructure/drizzle/automation-drizzle-state-machine-machine.repository.js';
export { automationStateMachineMachineTable } from './infrastructure/drizzle/automation-drizzle-state-machine-machine.schema.js';

// 3 - import services
import { AutomationCreateStateMachineMachineService } from './application/create/automation-create-state-machine-machine.service.js';
import { AutomationFindStateMachineMachineByIdService } from './application/find/automation-find-state-machine-machine-by-id.service.js';
import { AutomationFindStateMachineMachineService } from './application/find/automation-find-state-machine-machine.service.js';
import { AutomationGetStateMachineMachinesService } from './application/get/automation-get-state-machine-machines.service.js';
import { AutomationPaginateStateMachineMachinesService } from './application/paginate/automation-paginate-state-machine-machines.service.js';
import { AutomationUpdateStateMachineMachineByIdService } from './application/update/automation-update-state-machine-machine-by-id.service.js';

// 4 - import handlers
import { AutomationCreateStateMachineMachineHandler } from './application/create/automation-create-state-machine-machine.handler.js';
import { AutomationFindStateMachineMachineByIdHandler } from './application/find/automation-find-state-machine-machine-by-id.handler.js';
import { AutomationFindStateMachineMachineHandler } from './application/find/automation-find-state-machine-machine.handler.js';
import { AutomationGetStateMachineMachinesHandler } from './application/get/automation-get-state-machine-machines.handler.js';
import { AutomationPaginateStateMachineMachinesHandler } from './application/paginate/automation-paginate-state-machine-machines.handler.js';
import { AutomationUpdateStateMachineMachineByIdHandler } from './application/update/automation-update-state-machine-machine-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateStateMachineMachineService,
  AutomationFindStateMachineMachineByIdService,
  AutomationFindStateMachineMachineService,
  AutomationGetStateMachineMachinesService,
  AutomationPaginateStateMachineMachinesService,
  AutomationUpdateStateMachineMachineByIdService,
};

// 6 - export handlers
export {
  AutomationCreateStateMachineMachineHandler,
  AutomationFindStateMachineMachineByIdHandler,
  AutomationFindStateMachineMachineHandler,
  AutomationGetStateMachineMachinesHandler,
  AutomationPaginateStateMachineMachinesHandler,
  AutomationUpdateStateMachineMachineByIdHandler,
};

export const AutomationStateMachineMachineHandlers = [
  AutomationCreateStateMachineMachineHandler,
  AutomationPaginateStateMachineMachinesHandler,
  AutomationGetStateMachineMachinesHandler,
  AutomationFindStateMachineMachineByIdHandler,
  AutomationFindStateMachineMachineHandler,
  AutomationUpdateStateMachineMachineByIdHandler,
];

export const AutomationStateMachineMachineServices = [
  AutomationCreateStateMachineMachineService,
  AutomationPaginateStateMachineMachinesService,
  AutomationGetStateMachineMachinesService,
  AutomationFindStateMachineMachineService,
  AutomationFindStateMachineMachineByIdService,
  AutomationUpdateStateMachineMachineByIdService,
];
