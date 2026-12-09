/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationStateMachineState } from '@api/graphql.js';
import { AutomationFindStateMachineStateByIdHandler } from '@app/automation/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineState.get')
export class AutomationFindStateMachineStateByIdResolver {
  constructor(private readonly handler: AutomationFindStateMachineStateByIdHandler) {}

  @Query('automationFindStateMachineStateById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationStateMachineState> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
