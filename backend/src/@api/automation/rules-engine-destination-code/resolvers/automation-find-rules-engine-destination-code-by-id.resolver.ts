/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCode } from '@api/graphql.js';
import { AutomationFindRulesEngineDestinationCodeByIdHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCode.get')
export class AutomationFindRulesEngineDestinationCodeByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineDestinationCodeByIdHandler) {}

  @Query('automationFindRulesEngineDestinationCodeById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineDestinationCode> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
