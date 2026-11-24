/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import {
  AutomationCreateStateMachineStateInput,
  AutomationStateMachineState,
} from '@api/graphql.js';
import { AutomationCreateStateMachineStateHandler } from '@app/automation/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineState.create')
export class AutomationCreateStateMachineStateResolver {
  constructor(private readonly handler: AutomationCreateStateMachineStateHandler) {}

  @Mutation('automationCreateStateMachineState')
  async main(
    @Args('payload') payload: AutomationCreateStateMachineStateInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationStateMachineState> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
