/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailbox } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDestinationCodeMailboxByIdHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCodeMailbox.delete')
export class AutomationDeleteRulesEngineDestinationCodeMailboxByIdResolver {
  constructor(
    private readonly handler: AutomationDeleteRulesEngineDestinationCodeMailboxByIdHandler,
  ) {}

  @Mutation('automationDeleteRulesEngineDestinationCodeMailboxById')
  async main(
    @Args('rulesEngineDestinationCodeId') rulesEngineDestinationCodeId: string,
    @Args('mailboxId') mailboxId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox> {
    return await this.handler.main(rulesEngineDestinationCodeId, mailboxId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
