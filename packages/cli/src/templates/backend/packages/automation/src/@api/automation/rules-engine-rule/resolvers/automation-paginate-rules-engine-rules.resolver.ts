/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateRulesEngineRulesHandler } from '@app/automation/rules-engine-rule/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineRule.get')
export class AutomationPaginateRulesEngineRulesResolver {
  constructor(private readonly handler: AutomationPaginateRulesEngineRulesHandler) {}

  @Query('automationPaginateRulesEngineRules')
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
