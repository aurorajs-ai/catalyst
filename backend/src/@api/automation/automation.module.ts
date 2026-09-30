/**
 * @aurora-catalyst-generated
 * @source cliter/automation
 */
import {
  AutomationHandlers,
  AutomationRepositories,
  AutomationServices,
} from '@app/automation/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import {
  AutomationStateMachineReaderAdapter,
  AutomationStateMachineRegistrarAdapter,
  AutomationStateMachineTransitionerAdapter,
} from '@bridges/automation/state-machine/adapters/index.js';
import { Module } from '@nestjs/common';
import { AutomationSeeder } from './automation.seeder.js';
import {
  AutomationStateMachineCategoryApiControllers,
  AutomationStateMachineCategoryApiResolvers,
} from './state-machine-category/index.js';
import {
  AutomationStateMachineHistoryApiControllers,
  AutomationStateMachineHistoryApiResolvers,
} from './state-machine-history/index.js';
import {
  AutomationStateMachineMachineApiControllers,
  AutomationStateMachineMachineApiResolvers,
} from './state-machine-machine/index.js';
import {
  AutomationStateMachineStateApiControllers,
  AutomationStateMachineStateApiResolvers,
} from './state-machine-state/index.js';
import {
  AutomationStateMachineTransitionRoleApiControllers,
  AutomationStateMachineTransitionRoleApiResolvers,
} from './state-machine-transition-role/index.js';
import {
  AutomationStateMachineTransitionApiControllers,
  AutomationStateMachineTransitionApiResolvers,
} from './state-machine-transition/index.js';

@Module({
  imports: [SharedModule],
  controllers: [
    ...AutomationStateMachineMachineApiControllers,
    ...AutomationStateMachineCategoryApiControllers,
    ...AutomationStateMachineStateApiControllers,
    ...AutomationStateMachineTransitionApiControllers,
    ...AutomationStateMachineTransitionRoleApiControllers,
    ...AutomationStateMachineHistoryApiControllers,
  ],
  providers: [
    AutomationSeeder,
    ...AutomationHandlers,
    ...AutomationServices,
    ...AutomationRepositories,
    // The three state-machine adapters implement the open-host IAutomationStateMachine{Registrar,
    // Transitioner,Reader} ports (add-configurable-state-machine, design.md D3). Zero-leak:
    // registered here so they inject the generated state-machine services intra-module without
    // exporting them. Only the adapters are exported; BridgesModule wires the port tokens via
    // useExisting.
    AutomationStateMachineRegistrarAdapter,
    AutomationStateMachineTransitionerAdapter,
    AutomationStateMachineReaderAdapter,
    ...AutomationStateMachineMachineApiResolvers,
    ...AutomationStateMachineCategoryApiResolvers,
    ...AutomationStateMachineStateApiResolvers,
    ...AutomationStateMachineTransitionApiResolvers,
    ...AutomationStateMachineTransitionRoleApiResolvers,
    ...AutomationStateMachineHistoryApiResolvers,
  ],
  exports: [
    AutomationStateMachineRegistrarAdapter,
    AutomationStateMachineTransitionerAdapter,
    AutomationStateMachineReaderAdapter,
  ],
})
export class AutomationModule {}
