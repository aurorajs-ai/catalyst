/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsStateMachineTransition } from '@api/graphql.js';
import { ToolsFindStateMachineTransitionByIdService } from '@app/tools/state-machine-transition/application/find/tools-find-state-machine-transition-by-id.service.js';
import { ToolsStateMachineTransitionFieldSchema } from '@app/tools/state-machine-transition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineTransitionByIdHandler {
  constructor(private readonly findByIdService: ToolsFindStateMachineTransitionByIdService) {}

  @Format(ToolsStateMachineTransitionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransition> {
    const stateMachineTransition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineTransition) {
      throw new NotFoundException(`ToolsStateMachineTransition with id: ${id}, not found`);
    }

    return stateMachineTransition;
  }
}
