/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationRulesEngineField } from '@api/graphql.js';
import { AutomationFindRulesEngineFieldByIdHandler } from '@app/automation/rules-engine-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineField.get')
export class AutomationFindRulesEngineFieldByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineFieldByIdHandler) {}

  @Query('automationFindRulesEngineFieldById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineField> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
