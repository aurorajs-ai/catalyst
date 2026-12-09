/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineDefinitionColumn } from '@api/graphql.js';
import { AutomationGetRulesEngineDefinitionColumnsHandler } from '@app/automation/rules-engine-definition-column/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinitionColumn.get')
export class AutomationGetRulesEngineDefinitionColumnsResolver {
  constructor(private readonly handler: AutomationGetRulesEngineDefinitionColumnsHandler) {}

  @Query('automationGetRulesEngineDefinitionColumns')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDefinitionColumn[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
