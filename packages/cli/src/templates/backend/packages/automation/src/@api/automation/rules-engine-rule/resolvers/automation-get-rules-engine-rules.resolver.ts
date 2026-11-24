/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationRulesEngineRule } from '@api/graphql.js';
import { AutomationGetRulesEngineRulesHandler } from '@app/automation/rules-engine-rule/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineRule.get')
export class AutomationGetRulesEngineRulesResolver {
  constructor(private readonly handler: AutomationGetRulesEngineRulesHandler) {}

  @Query('automationGetRulesEngineRules')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineRule[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
