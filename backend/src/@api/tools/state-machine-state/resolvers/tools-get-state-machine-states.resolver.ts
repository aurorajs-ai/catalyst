/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineState } from '@api/graphql.js';
import { ToolsGetStateMachineStatesHandler } from '@app/tools/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineState.get')
export class ToolsGetStateMachineStatesResolver {
  constructor(private readonly handler: ToolsGetStateMachineStatesHandler) {}

  @Query('toolsGetStateMachineStates')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsStateMachineState[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
