/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationCreateRulesEngineMailboxInput,
  AutomationRulesEngineMailbox,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineMailboxService } from '@app/automation/rules-engine-mailbox/application/create/automation-create-rules-engine-mailbox.service.js';
import { AutomationFindRulesEngineMailboxByIdService } from '@app/automation/rules-engine-mailbox/application/find/automation-find-rules-engine-mailbox-by-id.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineMailboxHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineMailboxService,
    private readonly findByIdService: AutomationFindRulesEngineMailboxByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineMailbox.created')
  @ApplySchema({ schema: AutomationRulesEngineMailboxFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineMailboxInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
