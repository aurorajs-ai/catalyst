/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailbox } from '@api/graphql.js';
import { AutomationFindRulesEngineMailboxByIdService } from '@app/automation/rules-engine-mailbox/application/find/automation-find-rules-engine-mailbox-by-id.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineMailboxByIdHandler {
  constructor(private readonly findByIdService: AutomationFindRulesEngineMailboxByIdService) {}

  @Format(AutomationRulesEngineMailboxFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox> {
    const rulesEngineMailbox = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineMailbox) {
      throw new NotFoundException(`AutomationRulesEngineMailbox with id: ${id}, not found`);
    }

    return rulesEngineMailbox;
  }
}
