/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsStateMachineTransition } from '@api/graphql.js';
import { ToolsDrizzleStateMachineTransitionRepository } from '@app/tools/state-machine-transition/infrastructure/drizzle/tools-drizzle-state-machine-transition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineTransitionService {
  constructor(private readonly repository: ToolsDrizzleStateMachineTransitionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransition> {
    const stateMachineTransition = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return stateMachineTransition;
  }
}
