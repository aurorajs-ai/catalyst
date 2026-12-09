/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import {
  AutomationStateMachineState,
  AutomationUpdateStateMachineStateByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateStateMachineStateByIdHandler } from '@app/automation/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineState.update')
export class AutomationUpdateStateMachineStateByIdResolver {
  constructor(private readonly handler: AutomationUpdateStateMachineStateByIdHandler) {}

  @Mutation('automationUpdateStateMachineStateById')
  async main(
    @Args('payload') payload: AutomationUpdateStateMachineStateByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationStateMachineState> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
