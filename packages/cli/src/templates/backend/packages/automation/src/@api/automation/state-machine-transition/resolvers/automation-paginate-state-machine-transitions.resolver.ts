/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateStateMachineTransitionsHandler } from '@app/automation/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineTransition.get')
export class AutomationPaginateStateMachineTransitionsResolver {
  constructor(private readonly handler: AutomationPaginateStateMachineTransitionsHandler) {}

  @Query('automationPaginateStateMachineTransitions')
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
