/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateRulesEngineDestinationCodesHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCode.get')
export class AutomationPaginateRulesEngineDestinationCodesResolver {
  constructor(private readonly handler: AutomationPaginateRulesEngineDestinationCodesHandler) {}

  @Query('automationPaginateRulesEngineDestinationCodes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
