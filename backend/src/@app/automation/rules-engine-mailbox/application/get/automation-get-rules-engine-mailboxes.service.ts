/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailbox } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineMailboxRepository } from '@app/automation/rules-engine-mailbox/infrastructure/drizzle/automation-drizzle-rules-engine-mailbox.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineMailboxesService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineMailboxRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
