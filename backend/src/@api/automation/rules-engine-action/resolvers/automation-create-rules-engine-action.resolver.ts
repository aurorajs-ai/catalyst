/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import {
  AutomationCreateRulesEngineActionInput,
  AutomationRulesEngineAction,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineActionHandler } from '@app/automation/rules-engine-action/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineAction.create')
export class AutomationCreateRulesEngineActionResolver {
  constructor(private readonly handler: AutomationCreateRulesEngineActionHandler) {}

  @Mutation('automationCreateRulesEngineAction')
  async main(
    @Args('payload') payload: AutomationCreateRulesEngineActionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineAction> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
