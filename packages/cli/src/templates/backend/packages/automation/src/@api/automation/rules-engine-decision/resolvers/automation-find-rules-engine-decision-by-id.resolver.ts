/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationRulesEngineDecision } from '@api/graphql.js';
import { AutomationFindRulesEngineDecisionByIdHandler } from '@app/automation/rules-engine-decision/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDecision.get')
export class AutomationFindRulesEngineDecisionByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineDecisionByIdHandler) {}

  @Query('automationFindRulesEngineDecisionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDecision> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
