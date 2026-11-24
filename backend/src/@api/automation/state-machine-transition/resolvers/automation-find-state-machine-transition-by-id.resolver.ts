/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineTransition } from '@api/graphql.js';
import { AutomationFindStateMachineTransitionByIdHandler } from '@app/automation/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineTransition.get')
export class AutomationFindStateMachineTransitionByIdResolver {
  constructor(private readonly handler: AutomationFindStateMachineTransitionByIdHandler) {}

  @Query('automationFindStateMachineTransitionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationStateMachineTransition> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
