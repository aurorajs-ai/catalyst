/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailbox } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineMailboxRepository } from '@app/automation/rules-engine-mailbox/infrastructure/drizzle/automation-drizzle-rules-engine-mailbox.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineMailboxByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineMailboxRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox> {
    const rulesEngineMailbox = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return rulesEngineMailbox;
  }
}
