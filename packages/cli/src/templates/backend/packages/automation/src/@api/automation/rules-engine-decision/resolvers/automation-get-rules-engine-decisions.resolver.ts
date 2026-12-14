/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationRulesEngineDecision } from '@api/graphql.js';
import { AutomationGetRulesEngineDecisionsHandler } from '@app/automation/rules-engine-decision/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDecision.get')
export class AutomationGetRulesEngineDecisionsResolver {
  constructor(private readonly handler: AutomationGetRulesEngineDecisionsHandler) {}

  @Query('automationGetRulesEngineDecisions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDecision[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
