/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsStateMachineTransition } from '@api/graphql.js';
import { ToolsFindStateMachineTransitionHandler } from '@app/tools/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransition.get')
export class ToolsFindStateMachineTransitionResolver {
  constructor(private readonly handler: ToolsFindStateMachineTransitionHandler) {}

  @Query('toolsFindStateMachineTransition')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsStateMachineTransition> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
