/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationRulesEngineDefinitionRow } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionRowByIdHandler } from '@app/automation/rules-engine-definition-row/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinitionRow.get')
export class AutomationFindRulesEngineDefinitionRowByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineDefinitionRowByIdHandler) {}

  @Query('automationFindRulesEngineDefinitionRowById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDefinitionRow> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
