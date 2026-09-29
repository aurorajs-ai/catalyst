/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsStateMachineHistory } from '@api/graphql.js';
import { ToolsFindStateMachineHistoryByIdHandler } from '@app/tools/state-machine-history/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineHistory.get')
export class ToolsFindStateMachineHistoryByIdResolver {
  constructor(private readonly handler: ToolsFindStateMachineHistoryByIdHandler) {}

  @Query('toolsFindStateMachineHistoryById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsStateMachineHistory> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
