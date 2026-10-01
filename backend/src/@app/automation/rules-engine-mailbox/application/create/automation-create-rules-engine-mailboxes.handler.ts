/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationCreateRulesEngineMailboxInput } from '@api/graphql.js';
import { AutomationCreateRulesEngineMailboxesService } from '@app/automation/rules-engine-mailbox/application/create/automation-create-rules-engine-mailboxes.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineMailboxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineMailboxesService,
  ) {}

  @EmitEvent('automation.rulesEngineMailbox.created', { returnInputPayload: true })
  @ApplySchema({ schema: AutomationRulesEngineMailboxFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineMailboxInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
