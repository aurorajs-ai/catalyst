/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCodeMailbox,
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineDestinationCodeMailboxByIdService } from '@app/automation/rules-engine-destination-code-mailbox/application/find/automation-find-rules-engine-destination-code-mailbox-by-id.service.js';
import { AutomationUpdateRulesEngineDestinationCodeMailboxByIdService } from '@app/automation/rules-engine-destination-code-mailbox/application/update/automation-update-rules-engine-destination-code-mailbox-by-id.service.js';
import { AutomationRulesEngineDestinationCodeMailboxFieldSchema } from '@app/automation/rules-engine-destination-code-mailbox/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineDestinationCodeMailboxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineDestinationCodeMailboxByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDestinationCodeMailboxByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCodeMailbox.updated')
  @ApplySchema({
    schema: AutomationRulesEngineDestinationCodeMailboxFieldSchema,
    operation: 'update',
  })
  async main(
    payload: AutomationUpdateRulesEngineDestinationCodeMailboxByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox> {
    const rulesEngineDestinationCodeMailbox = await this.findByIdService.main(
      payload.rulesEngineDestinationCodeId,
      payload.mailboxId,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDestinationCodeMailbox) {
      throw new NotFoundException(
        `AutomationRulesEngineDestinationCodeMailbox with rulesEngineDestinationCodeId: ${payload.rulesEngineDestinationCodeId}, mailboxId: ${payload.mailboxId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineDestinationCodeMailbox);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        rulesEngineDestinationCodeId: payload.rulesEngineDestinationCodeId,
        mailboxId: payload.mailboxId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.rulesEngineDestinationCodeId,
      payload.mailboxId,
      constraint,
      handlerMeta,
    );
  }
}
