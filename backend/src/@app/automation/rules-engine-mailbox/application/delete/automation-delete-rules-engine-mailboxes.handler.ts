/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailbox } from '@api/graphql.js';
import { AutomationDeleteRulesEngineMailboxesService } from '@app/automation/rules-engine-mailbox/application/delete/automation-delete-rules-engine-mailboxes.service.js';
import { AutomationGetRulesEngineMailboxesService } from '@app/automation/rules-engine-mailbox/application/get/automation-get-rules-engine-mailboxes.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineMailboxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: AutomationDeleteRulesEngineMailboxesService,
    private readonly getService: AutomationGetRulesEngineMailboxesService,
  ) {}

  @EmitEvent('automation.rulesEngineMailbox.deleted')
  @Format(AutomationRulesEngineMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox[]> {
    const rulesEngineMailboxes = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return rulesEngineMailboxes;
  }
}
