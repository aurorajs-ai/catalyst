/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailbox } from '@api/graphql.js';
import { AutomationFindRulesEngineDestinationCodeMailboxHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCodeMailbox.get')
export class AutomationFindRulesEngineDestinationCodeMailboxResolver {
  constructor(private readonly handler: AutomationFindRulesEngineDestinationCodeMailboxHandler) {}

  @Query('automationFindRulesEngineDestinationCodeMailbox')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
