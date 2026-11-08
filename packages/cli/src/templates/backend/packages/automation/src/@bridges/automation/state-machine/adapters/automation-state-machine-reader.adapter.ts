/**
 * Supplier-side adapter for the `IAutomationStateMachineReader` port (add-configurable-state-machine,
 * design.md D3). Zero-leak variant: registered in `AutomationModule.providers`.
 */
import { AutomationFindStateMachineMachineService } from '@app/automation/state-machine-machine/index.js';
import { AutomationFindStateMachineStateService } from '@app/automation/state-machine-state/index.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type {
  AutomationStateMachineStateSnapshot,
  IAutomationStateMachineReader,
} from '../ports/index.js';
import { toAutomationStateMachineStateSnapshot } from './automation-state-machine-state-snapshot.mapper.js';

@Injectable()
export class AutomationStateMachineReaderAdapter implements IAutomationStateMachineReader {
  constructor(
    private readonly findMachineService: AutomationFindStateMachineMachineService,
    private readonly findStateService: AutomationFindStateMachineStateService,
  ) {}

  /** @rule BR-AUTOMATION-STATE-MACHINE-009 */
  async findStateByCode(
    entityType: string,
    field: string,
    code: string,
  ): Promise<AutomationStateMachineStateSnapshot | null> {
    const machine = await this.findMachineService.main({
      where: { entityType: { eq: entityType }, field: { eq: field } },
    } satisfies QueryStatement);

    if (!machine) return null;

    const state = await this.findStateService.main({
      where: { machineId: { eq: machine.id }, code: { eq: code } },
      relations: { category: true },
    } satisfies QueryStatement);

    if (!state) return null;

    return toAutomationStateMachineStateSnapshot(state);
  }
}
