/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsStateMachineTransitionRole,
  ToolsUpdateStateMachineTransitionRolesInput,
} from '@api/graphql.js';
import { ToolsUpdateStateMachineTransitionRolesHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransitionRole.update')
export class ToolsUpdateStateMachineTransitionRolesResolver {
  constructor(private readonly handler: ToolsUpdateStateMachineTransitionRolesHandler) {}

  @Mutation('toolsUpdateStateMachineTransitionRoles')
  async main(
    @Args('payload') payload: ToolsUpdateStateMachineTransitionRolesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineTransitionRole[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
