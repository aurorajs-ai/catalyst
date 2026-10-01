/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationCreateRulesEngineDestinationCodeMailboxInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDestinationCodeMailboxRepository } from '@app/automation/rules-engine-destination-code-mailbox/infrastructure/drizzle/automation-drizzle-rules-engine-destination-code-mailbox.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateRulesEngineDestinationCodeMailboxesService {
  constructor(
    private readonly repository: AutomationDrizzleRulesEngineDestinationCodeMailboxRepository,
  ) {}

  async main(
    payload: AutomationCreateRulesEngineDestinationCodeMailboxInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
