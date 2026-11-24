/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { AutomationRulesEngineCondition } from '@api/graphql.js';
import { AutomationGetRulesEngineConditionsHandler } from '@app/automation/rules-engine-condition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineCondition.get')
export class AutomationGetRulesEngineConditionsResolver {
  constructor(private readonly handler: AutomationGetRulesEngineConditionsHandler) {}

  @Query('automationGetRulesEngineConditions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineCondition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
