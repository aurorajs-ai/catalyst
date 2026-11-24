/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationStateMachineState } from '@api/graphql.js';
import { AutomationGetStateMachineStatesHandler } from '@app/automation/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineState.get')
export class AutomationGetStateMachineStatesResolver {
  constructor(private readonly handler: AutomationGetStateMachineStatesHandler) {}

  @Query('automationGetStateMachineStates')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationStateMachineState[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
