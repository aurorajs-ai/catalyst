/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailbox } from '@api/graphql.js';
import { AutomationFindRulesEngineMailboxHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineMailbox.get')
export class AutomationFindRulesEngineMailboxResolver {
  constructor(private readonly handler: AutomationFindRulesEngineMailboxHandler) {}

  @Query('automationFindRulesEngineMailbox')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineMailbox> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
