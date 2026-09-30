/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsCreateStateMachineHistoryInput, ToolsStateMachineHistory } from '@api/graphql.js';
import { ToolsCreateStateMachineHistoryService } from '@app/tools/state-machine-history/application/create/tools-create-state-machine-history.service.js';
import { ToolsFindStateMachineHistoryByIdService } from '@app/tools/state-machine-history/application/find/tools-find-state-machine-history-by-id.service.js';
import { ToolsStateMachineHistoryFieldSchema } from '@app/tools/state-machine-history/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateStateMachineHistoryHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateStateMachineHistoryService,
    private readonly findByIdService: ToolsFindStateMachineHistoryByIdService,
  ) {}

  @EmitEvent('tools.stateMachineHistory.created')
  @ApplySchema({ schema: ToolsStateMachineHistoryFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateStateMachineHistoryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineHistory> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
