/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsStateMachineTransition } from '@api/graphql.js';
import { ToolsDrizzleStateMachineTransitionRepository } from '@app/tools/state-machine-transition/infrastructure/drizzle/tools-drizzle-state-machine-transition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineTransitionByIdService {
  constructor(private readonly repository: ToolsDrizzleStateMachineTransitionRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransition> {
    const stateMachineTransition = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return stateMachineTransition;
  }
}
