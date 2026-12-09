/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineTransition } from '@api/graphql.js';
import { AutomationGetStateMachineTransitionsHandler } from '@app/automation/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineTransition.get')
export class AutomationGetStateMachineTransitionsResolver {
  constructor(private readonly handler: AutomationGetStateMachineTransitionsHandler) {}

  @Query('automationGetStateMachineTransitions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationStateMachineTransition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
