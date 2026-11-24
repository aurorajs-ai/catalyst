/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineDefinitionColumn } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionColumnByIdHandler } from '@app/automation/rules-engine-definition-column/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinitionColumn.get')
export class AutomationFindRulesEngineDefinitionColumnByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineDefinitionColumnByIdHandler) {}

  @Query('automationFindRulesEngineDefinitionColumnById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDefinitionColumn> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
