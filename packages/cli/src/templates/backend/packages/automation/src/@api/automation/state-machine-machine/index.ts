/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
// 1 - export DTOs
export { AutomationStateMachineMachineDto } from './dto/automation-state-machine-machine.dto.js';
export { AutomationUpdateStateMachineMachineByIdDto } from './dto/automation-update-state-machine-machine-by-id.dto.js';
export { AutomationUpdateStateMachineMachinesDto } from './dto/automation-update-state-machine-machines.dto.js';

// 2 - export controllers
export {
  AutomationFindStateMachineMachineByIdController,
  AutomationFindStateMachineMachineController,
  AutomationGetStateMachineMachinesController,
  AutomationPaginateStateMachineMachinesController,
  AutomationUpdateStateMachineMachineByIdController,
};

// 3 - export resolvers
export {
  AutomationFindStateMachineMachineByIdResolver,
  AutomationFindStateMachineMachineResolver,
  AutomationGetStateMachineMachinesResolver,
  AutomationPaginateStateMachineMachinesResolver,
  AutomationUpdateStateMachineMachineByIdResolver,
};

// 4 - import controllers
import { AutomationFindStateMachineMachineByIdController } from './controllers/automation-find-state-machine-machine-by-id.controller.js';
import { AutomationFindStateMachineMachineController } from './controllers/automation-find-state-machine-machine.controller.js';
import { AutomationGetStateMachineMachinesController } from './controllers/automation-get-state-machine-machines.controller.js';
import { AutomationPaginateStateMachineMachinesController } from './controllers/automation-paginate-state-machine-machines.controller.js';
import { AutomationUpdateStateMachineMachineByIdController } from './controllers/automation-update-state-machine-machine-by-id.controller.js';

// 5 - import resolvers
import { AutomationFindStateMachineMachineByIdResolver } from './resolvers/automation-find-state-machine-machine-by-id.resolver.js';
import { AutomationFindStateMachineMachineResolver } from './resolvers/automation-find-state-machine-machine.resolver.js';
import { AutomationGetStateMachineMachinesResolver } from './resolvers/automation-get-state-machine-machines.resolver.js';
import { AutomationPaginateStateMachineMachinesResolver } from './resolvers/automation-paginate-state-machine-machines.resolver.js';
import { AutomationUpdateStateMachineMachineByIdResolver } from './resolvers/automation-update-state-machine-machine-by-id.resolver.js';

export const AutomationStateMachineMachineApiControllers = [
  AutomationPaginateStateMachineMachinesController,
  AutomationGetStateMachineMachinesController,
  AutomationFindStateMachineMachineByIdController,
  AutomationFindStateMachineMachineController,
  AutomationUpdateStateMachineMachineByIdController,
];

export const AutomationStateMachineMachineApiResolvers = [
  AutomationPaginateStateMachineMachinesResolver,
  AutomationGetStateMachineMachinesResolver,
  AutomationFindStateMachineMachineByIdResolver,
  AutomationFindStateMachineMachineResolver,
  AutomationUpdateStateMachineMachineByIdResolver,
];
