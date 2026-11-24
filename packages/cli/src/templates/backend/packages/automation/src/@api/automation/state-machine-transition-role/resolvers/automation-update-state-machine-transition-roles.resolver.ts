/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationStateMachineTransitionRole,
  AutomationUpdateStateMachineTransitionRolesInput,
} from '@api/graphql.js';
import { AutomationUpdateStateMachineTransitionRolesHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineTransitionRole.update')
export class AutomationUpdateStateMachineTransitionRolesResolver {
  constructor(private readonly handler: AutomationUpdateStateMachineTransitionRolesHandler) {}

  @Mutation('automationUpdateStateMachineTransitionRoles')
  async main(
    @Args('payload') payload: AutomationUpdateStateMachineTransitionRolesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationStateMachineTransitionRole[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
