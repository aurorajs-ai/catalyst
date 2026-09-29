/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineState, ToolsUpdateStateMachineStateByIdInput } from '@api/graphql.js';
import { ToolsUpdateStateMachineStateByIdHandler } from '@app/tools/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineState.update')
export class ToolsUpdateStateMachineStateByIdResolver {
  constructor(private readonly handler: ToolsUpdateStateMachineStateByIdHandler) {}

  @Mutation('toolsUpdateStateMachineStateById')
  async main(
    @Args('payload') payload: ToolsUpdateStateMachineStateByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineState> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
