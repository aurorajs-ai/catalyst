/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationDrizzleRulesEngineDestinationCodeMailboxRepository } from '@app/automation/rules-engine-destination-code-mailbox/infrastructure/drizzle/automation-drizzle-rules-engine-destination-code-mailbox.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDeleteRulesEngineDestinationCodeMailboxByIdService {
  constructor(
    private readonly repository: AutomationDrizzleRulesEngineDestinationCodeMailboxRepository,
  ) {}

  async main(
    rulesEngineDestinationCodeId: string,
    mailboxId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const rulesEngineDestinationCodeMailbox = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        rulesEngineDestinationCodeId: rulesEngineDestinationCodeId,
        mailboxId: mailboxId,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        rulesEngineDestinationCodeId:
          rulesEngineDestinationCodeMailbox.rulesEngineDestinationCodeId,
        mailboxId: rulesEngineDestinationCodeMailbox.mailboxId,
      },
    });
  }
}
