/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import {
  AutomationCreateStateMachineMachineInput,
  AutomationStateMachineMachine,
} from '@api/graphql.js';
import { AutomationCreateStateMachineMachineService } from '@app/automation/state-machine-machine/application/create/automation-create-state-machine-machine.service.js';
import { AutomationFindStateMachineMachineByIdService } from '@app/automation/state-machine-machine/application/find/automation-find-state-machine-machine-by-id.service.js';
import { AutomationStateMachineMachineFieldSchema } from '@app/automation/state-machine-machine/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateStateMachineMachineHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateStateMachineMachineService,
    private readonly findByIdService: AutomationFindStateMachineMachineByIdService,
  ) {}

  @EmitEvent('automation.stateMachineMachine.created')
  @ApplySchema({ schema: AutomationStateMachineMachineFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateStateMachineMachineInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineMachine> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
