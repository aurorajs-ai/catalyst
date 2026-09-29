/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachine } from '@api/graphql.js';
import { ToolsGetStateMachineMachinesHandler } from '@app/tools/state-machine-machine/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineMachine.get')
export class ToolsGetStateMachineMachinesResolver {
  constructor(private readonly handler: ToolsGetStateMachineMachinesHandler) {}

  @Query('toolsGetStateMachineMachines')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsStateMachineMachine[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
