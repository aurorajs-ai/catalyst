/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsStateMachineTransitionRole,
  ToolsUpdateStateMachineTransitionRoleByIdInput,
} from '@api/graphql.js';
import { ToolsUpdateStateMachineTransitionRoleByIdHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransitionRole.update')
export class ToolsUpdateStateMachineTransitionRoleByIdResolver {
  constructor(private readonly handler: ToolsUpdateStateMachineTransitionRoleByIdHandler) {}

  @Mutation('toolsUpdateStateMachineTransitionRoleById')
  async main(
    @Args('payload') payload: ToolsUpdateStateMachineTransitionRoleByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineTransitionRole> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
