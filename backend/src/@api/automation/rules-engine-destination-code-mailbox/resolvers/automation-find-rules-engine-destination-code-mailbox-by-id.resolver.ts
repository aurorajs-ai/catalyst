/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailbox } from '@api/graphql.js';
import { AutomationFindRulesEngineDestinationCodeMailboxByIdHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCodeMailbox.get')
export class AutomationFindRulesEngineDestinationCodeMailboxByIdResolver {
  constructor(
    private readonly handler: AutomationFindRulesEngineDestinationCodeMailboxByIdHandler,
  ) {}

  @Query('automationFindRulesEngineDestinationCodeMailboxById')
  async main(
    @Args('rulesEngineDestinationCodeId') rulesEngineDestinationCodeId: string,
    @Args('mailboxId') mailboxId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox> {
    return await this.handler.main(rulesEngineDestinationCodeId, mailboxId, constraint, {
      timezone,
    });
  }
}
