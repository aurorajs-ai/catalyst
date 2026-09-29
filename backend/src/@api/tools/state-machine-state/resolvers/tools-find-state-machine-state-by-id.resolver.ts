/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineState } from '@api/graphql.js';
import { ToolsFindStateMachineStateByIdHandler } from '@app/tools/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineState.get')
export class ToolsFindStateMachineStateByIdResolver {
  constructor(private readonly handler: ToolsFindStateMachineStateByIdHandler) {}

  @Query('toolsFindStateMachineStateById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsStateMachineState> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
