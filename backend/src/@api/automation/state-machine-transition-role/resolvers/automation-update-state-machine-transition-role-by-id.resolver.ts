/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationStateMachineTransitionRole,
  AutomationUpdateStateMachineTransitionRoleByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateStateMachineTransitionRoleByIdHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineTransitionRole.update')
export class AutomationUpdateStateMachineTransitionRoleByIdResolver {
  constructor(private readonly handler: AutomationUpdateStateMachineTransitionRoleByIdHandler) {}

  @Mutation('automationUpdateStateMachineTransitionRoleById')
  async main(
    @Args('payload') payload: AutomationUpdateStateMachineTransitionRoleByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationStateMachineTransitionRole> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
