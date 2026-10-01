/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailbox } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDestinationCodeMailboxByIdService } from '@app/automation/rules-engine-destination-code-mailbox/application/delete/automation-delete-rules-engine-destination-code-mailbox-by-id.service.js';
import { AutomationFindRulesEngineDestinationCodeMailboxByIdService } from '@app/automation/rules-engine-destination-code-mailbox/application/find/automation-find-rules-engine-destination-code-mailbox-by-id.service.js';
import { AutomationRulesEngineDestinationCodeMailboxFieldSchema } from '@app/automation/rules-engine-destination-code-mailbox/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineDestinationCodeMailboxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineDestinationCodeMailboxByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDestinationCodeMailboxByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCodeMailbox.deleted')
  @Format(AutomationRulesEngineDestinationCodeMailboxFieldSchema)
  async main(
    rulesEngineDestinationCodeId: string,
    mailboxId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox> {
    const rulesEngineDestinationCodeMailbox = await this.findByIdService.main(
      rulesEngineDestinationCodeId,
      mailboxId,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDestinationCodeMailbox) {
      throw new NotFoundException(
        `AutomationRulesEngineDestinationCodeMailbox with rulesEngineDestinationCodeId: ${rulesEngineDestinationCodeId}, mailboxId: ${mailboxId}, not found`,
      );
    }

    await this.deleteByIdService.main(
      rulesEngineDestinationCodeId,
      mailboxId,
      constraint,
      handlerMeta,
    );

    return rulesEngineDestinationCodeMailbox;
  }
}
