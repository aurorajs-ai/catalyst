/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationCreateRulesEngineDestinationCodeMailboxInput } from '@api/graphql.js';
import { AutomationCreateRulesEngineDestinationCodeMailboxesService } from '@app/automation/rules-engine-destination-code-mailbox/application/create/automation-create-rules-engine-destination-code-mailboxes.service.js';
import { AutomationRulesEngineDestinationCodeMailboxFieldSchema } from '@app/automation/rules-engine-destination-code-mailbox/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineDestinationCodeMailboxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineDestinationCodeMailboxesService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCodeMailbox.created', { returnInputPayload: true })
  @ApplySchema({
    schema: AutomationRulesEngineDestinationCodeMailboxFieldSchema,
    operation: 'create',
  })
  async main(
    payload: AutomationCreateRulesEngineDestinationCodeMailboxInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
