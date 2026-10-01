/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateRulesEngineMailboxesHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineMailbox.get')
export class AutomationPaginateRulesEngineMailboxesResolver {
  constructor(private readonly handler: AutomationPaginateRulesEngineMailboxesHandler) {}

  @Query('automationPaginateRulesEngineMailboxes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
