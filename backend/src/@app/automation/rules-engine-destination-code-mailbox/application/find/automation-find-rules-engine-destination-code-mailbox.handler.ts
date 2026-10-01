/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailbox } from '@api/graphql.js';
import { AutomationFindRulesEngineDestinationCodeMailboxService } from '@app/automation/rules-engine-destination-code-mailbox/application/find/automation-find-rules-engine-destination-code-mailbox.service.js';
import { AutomationRulesEngineDestinationCodeMailboxFieldSchema } from '@app/automation/rules-engine-destination-code-mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDestinationCodeMailboxHandler {
  constructor(
    private readonly findService: AutomationFindRulesEngineDestinationCodeMailboxService,
  ) {}

  @Format(AutomationRulesEngineDestinationCodeMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox> {
    const rulesEngineDestinationCodeMailbox = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDestinationCodeMailbox) {
      throw new NotFoundException(`AutomationRulesEngineDestinationCodeMailbox not found`);
    }

    return rulesEngineDestinationCodeMailbox;
  }
}
