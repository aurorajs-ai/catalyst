/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationRulesEngineDefinition } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionByIdHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinition.get')
export class AutomationFindRulesEngineDefinitionByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineDefinitionByIdHandler) {}

  @Query('automationFindRulesEngineDefinitionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDefinition> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
