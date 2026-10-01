/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
 */
import {
  AutomationRulesEngineRule,
  AutomationUpdateRulesEngineRuleByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineRuleByIdHandler } from '@app/automation/rules-engine-rule/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineRule.update')
export class AutomationUpdateRulesEngineRuleByIdResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineRuleByIdHandler) {}

  @Mutation('automationUpdateRulesEngineRuleById')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineRuleByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineRule> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
