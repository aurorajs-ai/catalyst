/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationDrizzleRulesEngineMailboxRepository } from '@app/automation/rules-engine-mailbox/infrastructure/drizzle/automation-drizzle-rules-engine-mailbox.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDeleteRulesEngineMailboxByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineMailboxRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const rulesEngineMailbox = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(rulesEngineMailbox.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
