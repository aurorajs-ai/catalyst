/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCell } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionCellHandler } from '@app/automation/rules-engine-definition-cell/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinitionCell.get')
export class AutomationFindRulesEngineDefinitionCellResolver {
  constructor(private readonly handler: AutomationFindRulesEngineDefinitionCellHandler) {}

  @Query('automationFindRulesEngineDefinitionCell')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDefinitionCell> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
