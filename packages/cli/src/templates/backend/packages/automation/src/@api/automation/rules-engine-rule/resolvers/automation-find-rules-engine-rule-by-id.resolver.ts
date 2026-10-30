/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
 */
import { AutomationRulesEngineRule } from '@api/graphql.js';
import { AutomationFindRulesEngineRuleByIdHandler } from '@app/automation/rules-engine-rule/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineRule.get')
export class AutomationFindRulesEngineRuleByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineRuleByIdHandler) {}

  @Query('automationFindRulesEngineRuleById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineRule> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
