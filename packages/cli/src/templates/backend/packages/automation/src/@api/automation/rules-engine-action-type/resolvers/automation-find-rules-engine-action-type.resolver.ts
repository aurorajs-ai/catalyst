/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { AutomationRulesEngineActionType } from '@api/graphql.js';
import { AutomationFindRulesEngineActionTypeHandler } from '@app/automation/rules-engine-action-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineActionType.get')
export class AutomationFindRulesEngineActionTypeResolver {
  constructor(private readonly handler: AutomationFindRulesEngineActionTypeHandler) {}

  @Query('automationFindRulesEngineActionType')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineActionType> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
