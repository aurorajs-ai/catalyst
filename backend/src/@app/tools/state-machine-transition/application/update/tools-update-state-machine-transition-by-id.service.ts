/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsUpdateStateMachineTransitionByIdInput } from '@api/graphql.js';
import { ToolsDrizzleStateMachineTransitionRepository } from '@app/tools/state-machine-transition/infrastructure/drizzle/tools-drizzle-state-machine-transition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateStateMachineTransitionByIdService {
  constructor(private readonly repository: ToolsDrizzleStateMachineTransitionRepository) {}

  async main(
    payload: ToolsUpdateStateMachineTransitionByIdInput,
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
