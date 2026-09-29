/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsCreateStateMachineTransitionRoleInput,
  ToolsStateMachineTransitionRole,
} from '@api/graphql.js';
import { ToolsCreateStateMachineTransitionRoleHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransitionRole.create')
export class ToolsCreateStateMachineTransitionRoleResolver {
  constructor(private readonly handler: ToolsCreateStateMachineTransitionRoleHandler) {}

  @Mutation('toolsCreateStateMachineTransitionRole')
  async main(
    @Args('payload') payload: ToolsCreateStateMachineTransitionRoleInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineTransitionRole> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
