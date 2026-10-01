/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationUpdateRulesEngineMailboxByIdInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineMailboxRepository } from '@app/automation/rules-engine-mailbox/infrastructure/drizzle/automation-drizzle-rules-engine-mailbox.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateRulesEngineMailboxByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineMailboxRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineMailboxByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
