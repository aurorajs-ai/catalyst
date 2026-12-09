/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import {
  AutomationStateMachineCategory,
  AutomationUpdateStateMachineCategoryByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateStateMachineCategoryByIdHandler } from '@app/automation/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineCategory.update')
export class AutomationUpdateStateMachineCategoryByIdResolver {
  constructor(private readonly handler: AutomationUpdateStateMachineCategoryByIdHandler) {}

  @Mutation('automationUpdateStateMachineCategoryById')
  async main(
    @Args('payload') payload: AutomationUpdateStateMachineCategoryByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationStateMachineCategory> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
