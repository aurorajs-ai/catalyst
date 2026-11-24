/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationRulesEngineField } from '@api/graphql.js';
import { AutomationGetRulesEngineFieldsHandler } from '@app/automation/rules-engine-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineField.get')
export class AutomationGetRulesEngineFieldsResolver {
  constructor(private readonly handler: AutomationGetRulesEngineFieldsHandler) {}

  @Query('automationGetRulesEngineFields')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineField[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
