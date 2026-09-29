/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRole } from '@api/graphql.js';
import { ToolsFindStateMachineTransitionRoleByIdHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransitionRole.get')
export class ToolsFindStateMachineTransitionRoleByIdResolver {
  constructor(private readonly handler: ToolsFindStateMachineTransitionRoleByIdHandler) {}

  @Query('toolsFindStateMachineTransitionRoleById')
  async main(
    @Args('stateMachineTransitionId') stateMachineTransitionId: string,
    @Args('roleId') roleId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsStateMachineTransitionRole> {
    return await this.handler.main(stateMachineTransitionId, roleId, constraint, {
      timezone,
    });
  }
}
