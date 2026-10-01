/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationCreateRulesEngineMailboxInput,
  AutomationRulesEngineMailbox,
  AutomationUpdateRulesEngineMailboxByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineMailboxByIdService } from '@app/automation/rules-engine-mailbox/application/find/automation-find-rules-engine-mailbox-by-id.service.js';
import { AutomationUpsertRulesEngineMailboxService } from '@app/automation/rules-engine-mailbox/application/upsert/automation-upsert-rules-engine-mailbox.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpsertRulesEngineMailboxHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: AutomationUpsertRulesEngineMailboxService,
    private readonly findByIdService: AutomationFindRulesEngineMailboxByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineMailbox.upserted')
  @ApplySchema({ schema: AutomationRulesEngineMailboxFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineMailboxByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox> {
    await this.upsertService.main(payload as AutomationCreateRulesEngineMailboxInput, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
