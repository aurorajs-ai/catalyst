/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionRole } from '@api/graphql.js';
import { AutomationFindStateMachineTransitionRoleHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineTransitionRole.get')
export class AutomationFindStateMachineTransitionRoleResolver {
  constructor(private readonly handler: AutomationFindStateMachineTransitionRoleHandler) {}

  @Query('automationFindStateMachineTransitionRole')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationStateMachineTransitionRole> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
