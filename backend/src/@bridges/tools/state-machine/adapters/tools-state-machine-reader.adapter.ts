/**
 * Supplier-side adapter for the `IToolsStateMachineReader` port (add-configurable-state-machine,
 * design.md D3). Zero-leak variant: registered in `ToolsModule.providers`.
 */
import { ToolsFindStateMachineMachineService } from '@app/tools/state-machine-machine/index.js';
import { ToolsFindStateMachineStateService } from '@app/tools/state-machine-state/index.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { IToolsStateMachineReader, ToolsStateMachineStateSnapshot } from '../ports/index.js';
import { toToolsStateMachineStateSnapshot } from './tools-state-machine-state-snapshot.mapper.js';

@Injectable()
export class ToolsStateMachineReaderAdapter implements IToolsStateMachineReader {
  constructor(
    private readonly findMachineService: ToolsFindStateMachineMachineService,
    private readonly findStateService: ToolsFindStateMachineStateService,
  ) {}

  async findStateByCode(
    entityType: string,
    code: string,
  ): Promise<ToolsStateMachineStateSnapshot | null> {
    const machine = await this.findMachineService.main({
      where: { entityType: { eq: entityType } },
    } satisfies QueryStatement);

    if (!machine) return null;

    const state = await this.findStateService.main({
      where: { machineId: { eq: machine.id }, code: { eq: code } },
      relations: { category: true },
    } satisfies QueryStatement);

    if (!state) return null;

    return toToolsStateMachineStateSnapshot(state);
  }
}
