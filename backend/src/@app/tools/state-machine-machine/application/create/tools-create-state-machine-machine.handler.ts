/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsCreateStateMachineMachineInput, ToolsStateMachineMachine } from '@api/graphql.js';
import { ToolsCreateStateMachineMachineService } from '@app/tools/state-machine-machine/application/create/tools-create-state-machine-machine.service.js';
import { ToolsFindStateMachineMachineByIdService } from '@app/tools/state-machine-machine/application/find/tools-find-state-machine-machine-by-id.service.js';
import { ToolsStateMachineMachineFieldSchema } from '@app/tools/state-machine-machine/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateStateMachineMachineHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateStateMachineMachineService,
    private readonly findByIdService: ToolsFindStateMachineMachineByIdService,
  ) {}

  @EmitEvent('tools.stateMachineMachine.created')
  @ApplySchema({ schema: ToolsStateMachineMachineFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateStateMachineMachineInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineMachine> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
