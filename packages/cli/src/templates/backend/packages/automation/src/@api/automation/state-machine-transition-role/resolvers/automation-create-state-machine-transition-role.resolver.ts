/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationCreateStateMachineTransitionRoleInput,
  AutomationStateMachineTransitionRole,
} from '@api/graphql.js';
import { AutomationCreateStateMachineTransitionRoleHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineTransitionRole.create')
export class AutomationCreateStateMachineTransitionRoleResolver {
  constructor(private readonly handler: AutomationCreateStateMachineTransitionRoleHandler) {}

  @Mutation('automationCreateStateMachineTransitionRole')
  async main(
    @Args('payload') payload: AutomationCreateStateMachineTransitionRoleInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationStateMachineTransitionRole> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
