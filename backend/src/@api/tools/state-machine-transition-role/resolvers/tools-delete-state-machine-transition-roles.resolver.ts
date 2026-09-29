/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRole } from '@api/graphql.js';
import { ToolsDeleteStateMachineTransitionRolesHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransitionRole.delete')
export class ToolsDeleteStateMachineTransitionRolesResolver {
  constructor(private readonly handler: ToolsDeleteStateMachineTransitionRolesHandler) {}

  @Mutation('toolsDeleteStateMachineTransitionRoles')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineTransitionRole[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
