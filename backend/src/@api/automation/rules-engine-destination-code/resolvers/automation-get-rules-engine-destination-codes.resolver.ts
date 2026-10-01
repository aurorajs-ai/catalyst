/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCode } from '@api/graphql.js';
import { AutomationGetRulesEngineDestinationCodesHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCode.get')
export class AutomationGetRulesEngineDestinationCodesResolver {
  constructor(private readonly handler: AutomationGetRulesEngineDestinationCodesHandler) {}

  @Query('automationGetRulesEngineDestinationCodes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDestinationCode[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
