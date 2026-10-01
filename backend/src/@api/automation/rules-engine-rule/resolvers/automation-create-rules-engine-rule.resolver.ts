/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
 */
import { AutomationCreateRulesEngineRuleInput, AutomationRulesEngineRule } from '@api/graphql.js';
import { AutomationCreateRulesEngineRuleHandler } from '@app/automation/rules-engine-rule/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineRule.create')
export class AutomationCreateRulesEngineRuleResolver {
  constructor(private readonly handler: AutomationCreateRulesEngineRuleHandler) {}

  @Mutation('automationCreateRulesEngineRule')
  async main(
    @Args('payload') payload: AutomationCreateRulesEngineRuleInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineRule> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
