/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsStateMachineTransition } from '@api/graphql.js';
import { ToolsFindStateMachineTransitionService } from '@app/tools/state-machine-transition/application/find/tools-find-state-machine-transition.service.js';
import { ToolsStateMachineTransitionFieldSchema } from '@app/tools/state-machine-transition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineTransitionHandler {
  constructor(private readonly findService: ToolsFindStateMachineTransitionService) {}

  @Format(ToolsStateMachineTransitionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransition> {
    const stateMachineTransition = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!stateMachineTransition) {
      throw new NotFoundException(`ToolsStateMachineTransition not found`);
    }

    return stateMachineTransition;
  }
}
