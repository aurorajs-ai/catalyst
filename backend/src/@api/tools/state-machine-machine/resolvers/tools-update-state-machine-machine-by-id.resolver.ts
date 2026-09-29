/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachine, ToolsUpdateStateMachineMachineByIdInput } from '@api/graphql.js';
import { ToolsUpdateStateMachineMachineByIdHandler } from '@app/tools/state-machine-machine/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineMachine.update')
export class ToolsUpdateStateMachineMachineByIdResolver {
  constructor(private readonly handler: ToolsUpdateStateMachineMachineByIdHandler) {}

  @Mutation('toolsUpdateStateMachineMachineById')
  async main(
    @Args('payload') payload: ToolsUpdateStateMachineMachineByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineMachine> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
