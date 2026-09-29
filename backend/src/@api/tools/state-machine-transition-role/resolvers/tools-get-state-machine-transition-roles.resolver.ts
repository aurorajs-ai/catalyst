/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRole } from '@api/graphql.js';
import { ToolsGetStateMachineTransitionRolesHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransitionRole.get')
export class ToolsGetStateMachineTransitionRolesResolver {
  constructor(private readonly handler: ToolsGetStateMachineTransitionRolesHandler) {}

  @Query('toolsGetStateMachineTransitionRoles')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsStateMachineTransitionRole[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
