/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import {
  AutomationCreateStateMachineHistoryInput,
  AutomationStateMachineHistory,
} from '@api/graphql.js';
import { AutomationCreateStateMachineHistoryService } from '@app/automation/state-machine-history/application/create/automation-create-state-machine-history.service.js';
import { AutomationFindStateMachineHistoryByIdService } from '@app/automation/state-machine-history/application/find/automation-find-state-machine-history-by-id.service.js';
import { AutomationStateMachineHistoryFieldSchema } from '@app/automation/state-machine-history/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateStateMachineHistoryHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateStateMachineHistoryService,
    private readonly findByIdService: AutomationFindStateMachineHistoryByIdService,
  ) {}

  @EmitEvent('automation.stateMachineHistory.created')
  @ApplySchema({ schema: AutomationStateMachineHistoryFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateStateMachineHistoryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineHistory> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
