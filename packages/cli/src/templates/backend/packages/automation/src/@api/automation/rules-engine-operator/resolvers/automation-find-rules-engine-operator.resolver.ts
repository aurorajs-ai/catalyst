/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { AutomationRulesEngineOperator } from '@api/graphql.js';
import { AutomationFindRulesEngineOperatorHandler } from '@app/automation/rules-engine-operator/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineOperator.get')
export class AutomationFindRulesEngineOperatorResolver {
  constructor(private readonly handler: AutomationFindRulesEngineOperatorHandler) {}

  @Query('automationFindRulesEngineOperator')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineOperator> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
