/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { AutomationRulesEngineAction } from '@api/graphql.js';
import { AutomationFindRulesEngineActionHandler } from '@app/automation/rules-engine-action/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineAction.get')
export class AutomationFindRulesEngineActionResolver {
  constructor(private readonly handler: AutomationFindRulesEngineActionHandler) {}

  @Query('automationFindRulesEngineAction')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineAction> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
