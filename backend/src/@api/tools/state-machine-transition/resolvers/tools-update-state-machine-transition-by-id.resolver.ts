/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import {
  ToolsStateMachineTransition,
  ToolsUpdateStateMachineTransitionByIdInput,
} from '@api/graphql.js';
import { ToolsUpdateStateMachineTransitionByIdHandler } from '@app/tools/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineTransition.update')
export class ToolsUpdateStateMachineTransitionByIdResolver {
  constructor(private readonly handler: ToolsUpdateStateMachineTransitionByIdHandler) {}

  @Mutation('toolsUpdateStateMachineTransitionById')
  async main(
    @Args('payload') payload: ToolsUpdateStateMachineTransitionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineTransition> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
