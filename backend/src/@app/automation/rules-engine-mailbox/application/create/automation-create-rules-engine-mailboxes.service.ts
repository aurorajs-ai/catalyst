/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationCreateRulesEngineMailboxInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineMailboxRepository } from '@app/automation/rules-engine-mailbox/infrastructure/drizzle/automation-drizzle-rules-engine-mailbox.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateRulesEngineMailboxesService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineMailboxRepository) {}

  async main(
    payload: AutomationCreateRulesEngineMailboxInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
