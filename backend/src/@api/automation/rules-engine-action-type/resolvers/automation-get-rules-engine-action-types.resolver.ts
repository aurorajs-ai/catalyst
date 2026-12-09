/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { AutomationRulesEngineActionType } from '@api/graphql.js';
import { AutomationGetRulesEngineActionTypesHandler } from '@app/automation/rules-engine-action-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineActionType.get')
export class AutomationGetRulesEngineActionTypesResolver {
  constructor(private readonly handler: AutomationGetRulesEngineActionTypesHandler) {}

  @Query('automationGetRulesEngineActionTypes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineActionType[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
