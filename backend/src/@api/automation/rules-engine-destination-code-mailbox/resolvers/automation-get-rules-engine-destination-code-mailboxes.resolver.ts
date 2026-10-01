/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailbox } from '@api/graphql.js';
import { AutomationGetRulesEngineDestinationCodeMailboxesHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCodeMailbox.get')
export class AutomationGetRulesEngineDestinationCodeMailboxesResolver {
  constructor(private readonly handler: AutomationGetRulesEngineDestinationCodeMailboxesHandler) {}

  @Query('automationGetRulesEngineDestinationCodeMailboxes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
