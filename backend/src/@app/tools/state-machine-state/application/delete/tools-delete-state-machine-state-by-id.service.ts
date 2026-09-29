/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsDrizzleStateMachineStateRepository } from '@app/tools/state-machine-state/infrastructure/drizzle/tools-drizzle-state-machine-state.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteStateMachineStateByIdService {
  constructor(private readonly repository: ToolsDrizzleStateMachineStateRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const stateMachineState = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(stateMachineState.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
