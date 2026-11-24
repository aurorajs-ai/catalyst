/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import {
  AutomationStateMachineTransition,
  AutomationUpdateStateMachineTransitionByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateStateMachineTransitionByIdHandler } from '@app/automation/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineTransition.update')
export class AutomationUpdateStateMachineTransitionByIdResolver {
  constructor(private readonly handler: AutomationUpdateStateMachineTransitionByIdHandler) {}

  @Mutation('automationUpdateStateMachineTransitionById')
  async main(
    @Args('payload') payload: AutomationUpdateStateMachineTransitionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationStateMachineTransition> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
