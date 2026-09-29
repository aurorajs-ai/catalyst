/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsUpdateStateMachineMachineByIdInput } from '@api/graphql.js';
import { ToolsDrizzleStateMachineMachineRepository } from '@app/tools/state-machine-machine/infrastructure/drizzle/tools-drizzle-state-machine-machine.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateStateMachineMachineByIdService {
  constructor(private readonly repository: ToolsDrizzleStateMachineMachineRepository) {}

  async main(
    payload: ToolsUpdateStateMachineMachineByIdInput,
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
