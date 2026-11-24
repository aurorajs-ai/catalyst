/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateRulesEngineOperatorsHandler } from '@app/automation/rules-engine-operator/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineOperator.get')
export class AutomationPaginateRulesEngineOperatorsResolver {
  constructor(private readonly handler: AutomationPaginateRulesEngineOperatorsHandler) {}

  @Query('automationPaginateRulesEngineOperators')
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
