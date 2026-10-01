/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationUpdateRulesEngineDestinationCodeMailboxByIdInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDestinationCodeMailboxRepository } from '@app/automation/rules-engine-destination-code-mailbox/infrastructure/drizzle/automation-drizzle-rules-engine-destination-code-mailbox.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateRulesEngineDestinationCodeMailboxByIdService {
  constructor(
    private readonly repository: AutomationDrizzleRulesEngineDestinationCodeMailboxRepository,
  ) {}

  async main(
    payload: AutomationUpdateRulesEngineDestinationCodeMailboxByIdInput,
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
