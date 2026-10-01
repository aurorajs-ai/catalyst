/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailbox } from '@api/graphql.js';
import { AutomationFindRulesEngineMailboxService } from '@app/automation/rules-engine-mailbox/application/find/automation-find-rules-engine-mailbox.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineMailboxHandler {
  constructor(private readonly findService: AutomationFindRulesEngineMailboxService) {}

  @Format(AutomationRulesEngineMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox> {
    const rulesEngineMailbox = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!rulesEngineMailbox) {
      throw new NotFoundException(`AutomationRulesEngineMailbox not found`);
    }

    return rulesEngineMailbox;
  }
}
