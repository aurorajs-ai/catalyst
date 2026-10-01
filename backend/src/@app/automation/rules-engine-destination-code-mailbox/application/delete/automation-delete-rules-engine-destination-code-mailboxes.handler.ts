/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailbox } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDestinationCodeMailboxesService } from '@app/automation/rules-engine-destination-code-mailbox/application/delete/automation-delete-rules-engine-destination-code-mailboxes.service.js';
import { AutomationGetRulesEngineDestinationCodeMailboxesService } from '@app/automation/rules-engine-destination-code-mailbox/application/get/automation-get-rules-engine-destination-code-mailboxes.service.js';
import { AutomationRulesEngineDestinationCodeMailboxFieldSchema } from '@app/automation/rules-engine-destination-code-mailbox/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineDestinationCodeMailboxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: AutomationDeleteRulesEngineDestinationCodeMailboxesService,
    private readonly getService: AutomationGetRulesEngineDestinationCodeMailboxesService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCodeMailbox.deleted')
  @Format(AutomationRulesEngineDestinationCodeMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox[]> {
    const rulesEngineDestinationCodeMailboxes = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return rulesEngineDestinationCodeMailboxes;
  }
}
