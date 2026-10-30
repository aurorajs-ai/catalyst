/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-definition-row.aurora.yaml
 */
import { AutomationRulesEngineDefinitionRow } from '@api/graphql.js';
import { AutomationGetRulesEngineDefinitionRowsHandler } from '@app/automation/rules-engine-definition-row/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinitionRow.get')
export class AutomationGetRulesEngineDefinitionRowsResolver {
  constructor(private readonly handler: AutomationGetRulesEngineDefinitionRowsHandler) {}

  @Query('automationGetRulesEngineDefinitionRows')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDefinitionRow[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
