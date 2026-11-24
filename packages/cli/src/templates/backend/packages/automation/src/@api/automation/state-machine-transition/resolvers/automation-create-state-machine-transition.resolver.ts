/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import {
  AutomationCreateStateMachineTransitionInput,
  AutomationStateMachineTransition,
} from '@api/graphql.js';
import { AutomationCreateStateMachineTransitionHandler } from '@app/automation/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineTransition.create')
export class AutomationCreateStateMachineTransitionResolver {
  constructor(private readonly handler: AutomationCreateStateMachineTransitionHandler) {}

  @Mutation('automationCreateStateMachineTransition')
  async main(
    @Args('payload') payload: AutomationCreateStateMachineTransitionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationStateMachineTransition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
