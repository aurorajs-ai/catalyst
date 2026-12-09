/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { AutomationStateMachineHistory } from '@api/graphql.js';
import { AutomationFindStateMachineHistoryHandler } from '@app/automation/state-machine-history/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineHistory.get')
export class AutomationFindStateMachineHistoryResolver {
  constructor(private readonly handler: AutomationFindStateMachineHistoryHandler) {}

  @Query('automationFindStateMachineHistory')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationStateMachineHistory> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
