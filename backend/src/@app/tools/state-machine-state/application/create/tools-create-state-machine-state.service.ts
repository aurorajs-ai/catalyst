/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsDrizzleStateMachineStateRepository } from '@app/tools/state-machine-state/infrastructure/drizzle/tools-drizzle-state-machine-state.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsCreateStateMachineStatePayload } from '../tools-state-machine-state.payload-types.js';

@Injectable()
export class ToolsCreateStateMachineStateService {
  constructor(private readonly repository: ToolsDrizzleStateMachineStateRepository) {}

  async main(
    payload: ToolsCreateStateMachineStatePayload,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
