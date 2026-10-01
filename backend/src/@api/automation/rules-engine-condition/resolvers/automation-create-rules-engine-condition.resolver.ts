/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import {
  AutomationCreateRulesEngineConditionInput,
  AutomationRulesEngineCondition,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineConditionHandler } from '@app/automation/rules-engine-condition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineCondition.create')
export class AutomationCreateRulesEngineConditionResolver {
  constructor(private readonly handler: AutomationCreateRulesEngineConditionHandler) {}

  @Mutation('automationCreateRulesEngineCondition')
  async main(
    @Args('payload') payload: AutomationCreateRulesEngineConditionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineCondition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
