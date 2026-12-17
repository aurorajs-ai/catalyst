/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationStateMachineState } from '@api/graphql.js';
import { AutomationDeleteStateMachineStateByIdHandler } from '@app/automation/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineState.delete')
export class AutomationDeleteStateMachineStateByIdResolver {
  constructor(private readonly handler: AutomationDeleteStateMachineStateByIdHandler) {}

  @Mutation('automationDeleteStateMachineStateById')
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
