/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { AutomationStateMachineMachine } from '@api/graphql.js';
import { AutomationGetStateMachineMachinesHandler } from '@app/automation/state-machine-machine/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineMachine.get')
export class AutomationGetStateMachineMachinesResolver {
  constructor(private readonly handler: AutomationGetStateMachineMachinesHandler) {}

  @Query('automationGetStateMachineMachines')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationStateMachineMachine[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
