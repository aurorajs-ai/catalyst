/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsStateMachineTransition } from '@api/graphql.js';
import { ToolsDeleteStateMachineTransitionByIdService } from '@app/tools/state-machine-transition/application/delete/tools-delete-state-machine-transition-by-id.service.js';
import { ToolsFindStateMachineTransitionByIdService } from '@app/tools/state-machine-transition/application/find/tools-find-state-machine-transition-by-id.service.js';
import { ToolsStateMachineTransitionFieldSchema } from '@app/tools/state-machine-transition/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteStateMachineTransitionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteStateMachineTransitionByIdService,
    private readonly findByIdService: ToolsFindStateMachineTransitionByIdService,
  ) {}

  @EmitEvent('tools.stateMachineTransition.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return stateMachineTransition;
  }
}
