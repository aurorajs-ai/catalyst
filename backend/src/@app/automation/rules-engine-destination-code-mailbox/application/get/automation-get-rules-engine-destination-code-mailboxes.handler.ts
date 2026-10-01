/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailbox } from '@api/graphql.js';
import { AutomationGetRulesEngineDestinationCodeMailboxesService } from '@app/automation/rules-engine-destination-code-mailbox/application/get/automation-get-rules-engine-destination-code-mailboxes.service.js';
import { AutomationRulesEngineDestinationCodeMailboxFieldSchema } from '@app/automation/rules-engine-destination-code-mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineDestinationCodeMailboxesHandler {
  constructor(
    private readonly getService: AutomationGetRulesEngineDestinationCodeMailboxesService,
  ) {}

  @Format(AutomationRulesEngineDestinationCodeMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
