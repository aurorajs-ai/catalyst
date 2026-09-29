/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRole } from '@api/graphql.js';
import { ToolsDeleteStateMachineTransitionRoleByIdHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransitionRole.delete')
export class ToolsDeleteStateMachineTransitionRoleByIdResolver {
  constructor(private readonly handler: ToolsDeleteStateMachineTransitionRoleByIdHandler) {}

  @Mutation('toolsDeleteStateMachineTransitionRoleById')
  async main(
    @Args('stateMachineTransitionId') stateMachineTransitionId: string,
    @Args('roleId') roleId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineTransitionRole> {
    return await this.handler.main(stateMachineTransitionId, roleId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
