/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCell } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionCellByIdHandler } from '@app/automation/rules-engine-definition-cell/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinitionCell.get')
export class AutomationFindRulesEngineDefinitionCellByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineDefinitionCellByIdHandler) {}

  @Query('automationFindRulesEngineDefinitionCellById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDefinitionCell> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
