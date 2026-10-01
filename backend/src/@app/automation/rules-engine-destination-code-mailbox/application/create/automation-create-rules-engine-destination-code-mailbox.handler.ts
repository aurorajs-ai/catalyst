/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  AutomationCreateRulesEngineDestinationCodeMailboxInput,
  AutomationRulesEngineDestinationCodeMailbox,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineDestinationCodeMailboxService } from '@app/automation/rules-engine-destination-code-mailbox/application/create/automation-create-rules-engine-destination-code-mailbox.service.js';
import { AutomationFindRulesEngineDestinationCodeMailboxByIdService } from '@app/automation/rules-engine-destination-code-mailbox/application/find/automation-find-rules-engine-destination-code-mailbox-by-id.service.js';
import { AutomationRulesEngineDestinationCodeMailboxFieldSchema } from '@app/automation/rules-engine-destination-code-mailbox/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineDestinationCodeMailboxHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineDestinationCodeMailboxService,
    private readonly findByIdService: AutomationFindRulesEngineDestinationCodeMailboxByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCodeMailbox.created')
  @ApplySchema({
    schema: AutomationRulesEngineDestinationCodeMailboxFieldSchema,
    operation: 'create',
  })
  async main(
    payload: AutomationCreateRulesEngineDestinationCodeMailboxInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(
      payload.rulesEngineDestinationCodeId,
      payload.mailboxId,
      {},
      handlerMeta,
    );
  }
}
