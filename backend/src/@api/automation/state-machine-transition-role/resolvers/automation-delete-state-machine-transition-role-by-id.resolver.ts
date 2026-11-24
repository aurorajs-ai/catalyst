/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionRole } from '@api/graphql.js';
import { AutomationDeleteStateMachineTransitionRoleByIdHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineTransitionRole.delete')
export class AutomationDeleteStateMachineTransitionRoleByIdResolver {
  constructor(private readonly handler: AutomationDeleteStateMachineTransitionRoleByIdHandler) {}

  @Mutation('automationDeleteStateMachineTransitionRoleById')
  async main(
    @Args('stateMachineTransitionId') stateMachineTransitionId: string,
    @Args('roleId') roleId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationStateMachineTransitionRole> {
    return await this.handler.main(stateMachineTransitionId, roleId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
