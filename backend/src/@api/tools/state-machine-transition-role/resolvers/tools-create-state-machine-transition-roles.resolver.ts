/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsCreateStateMachineTransitionRoleInput } from '@api/graphql.js';
import { ToolsCreateStateMachineTransitionRolesHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransitionRole.create')
export class ToolsCreateStateMachineTransitionRolesResolver {
  constructor(private readonly handler: ToolsCreateStateMachineTransitionRolesHandler) {}

  @Mutation('toolsCreateStateMachineTransitionRoles')
  async main(
    @Args('payload') payload: ToolsCreateStateMachineTransitionRoleInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
