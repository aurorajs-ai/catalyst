/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailbox } from '@api/graphql.js';
import { AutomationFindRulesEngineMailboxByIdHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineMailbox.get')
export class AutomationFindRulesEngineMailboxByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineMailboxByIdHandler) {}

  @Query('automationFindRulesEngineMailboxById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineMailbox> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
