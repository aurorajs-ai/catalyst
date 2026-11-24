/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import {
  AutomationStateMachineMachine,
  AutomationUpdateStateMachineMachineByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateStateMachineMachineByIdHandler } from '@app/automation/state-machine-machine/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineMachine.update')
export class AutomationUpdateStateMachineMachineByIdResolver {
  constructor(private readonly handler: AutomationUpdateStateMachineMachineByIdHandler) {}

  @Mutation('automationUpdateStateMachineMachineById')
  async main(
    @Args('payload') payload: AutomationUpdateStateMachineMachineByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationStateMachineMachine> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
