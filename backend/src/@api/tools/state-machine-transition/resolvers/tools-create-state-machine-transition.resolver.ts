/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import {
  ToolsCreateStateMachineTransitionInput,
  ToolsStateMachineTransition,
} from '@api/graphql.js';
import { ToolsCreateStateMachineTransitionHandler } from '@app/tools/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransition.create')
export class ToolsCreateStateMachineTransitionResolver {
  constructor(private readonly handler: ToolsCreateStateMachineTransitionHandler) {}

  @Mutation('toolsCreateStateMachineTransition')
  async main(
    @Args('payload') payload: ToolsCreateStateMachineTransitionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineTransition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
