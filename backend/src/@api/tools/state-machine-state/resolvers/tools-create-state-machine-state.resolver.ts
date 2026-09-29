/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsCreateStateMachineStateInput, ToolsStateMachineState } from '@api/graphql.js';
import { ToolsCreateStateMachineStateHandler } from '@app/tools/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineState.create')
export class ToolsCreateStateMachineStateResolver {
  constructor(private readonly handler: ToolsCreateStateMachineStateHandler) {}

  @Mutation('toolsCreateStateMachineState')
  async main(
    @Args('payload') payload: ToolsCreateStateMachineStateInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineState> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
