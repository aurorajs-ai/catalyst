/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsDrizzleStateMachineStateRepository } from '@app/tools/state-machine-state/infrastructure/drizzle/tools-drizzle-state-machine-state.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsUpdateStateMachineStateByIdPayload } from '../tools-state-machine-state.payload-types.js';

@Injectable()
export class ToolsUpdateStateMachineStateByIdService {
  constructor(private readonly repository: ToolsDrizzleStateMachineStateRepository) {}

  async main(
    payload: ToolsUpdateStateMachineStateByIdPayload,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
