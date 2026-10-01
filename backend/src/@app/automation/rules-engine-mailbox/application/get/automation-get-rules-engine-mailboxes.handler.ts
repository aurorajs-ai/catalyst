/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailbox } from '@api/graphql.js';
import { AutomationGetRulesEngineMailboxesService } from '@app/automation/rules-engine-mailbox/application/get/automation-get-rules-engine-mailboxes.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineMailboxesHandler {
  constructor(private readonly getService: AutomationGetRulesEngineMailboxesService) {}

  @Format(AutomationRulesEngineMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
