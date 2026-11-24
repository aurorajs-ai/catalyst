/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateStateMachineStatesHandler } from '@app/automation/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineState.get')
export class AutomationPaginateStateMachineStatesResolver {
  constructor(private readonly handler: AutomationPaginateStateMachineStatesHandler) {}

  @Query('automationPaginateStateMachineStates')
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
