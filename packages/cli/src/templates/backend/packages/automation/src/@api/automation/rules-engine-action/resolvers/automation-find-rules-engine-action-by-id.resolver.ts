/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { AutomationRulesEngineAction } from '@api/graphql.js';
import { AutomationFindRulesEngineActionByIdHandler } from '@app/automation/rules-engine-action/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineAction.get')
export class AutomationFindRulesEngineActionByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineActionByIdHandler) {}

  @Query('automationFindRulesEngineActionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineAction> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
