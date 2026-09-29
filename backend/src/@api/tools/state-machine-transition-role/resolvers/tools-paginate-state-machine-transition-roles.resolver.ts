/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateStateMachineTransitionRolesHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransitionRole.get')
export class ToolsPaginateStateMachineTransitionRolesResolver {
  constructor(private readonly handler: ToolsPaginateStateMachineTransitionRolesHandler) {}

  @Query('toolsPaginateStateMachineTransitionRoles')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
