/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import {
  AutomationRulesEngineCondition,
  AutomationUpdateRulesEngineConditionByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineConditionByIdHandler } from '@app/automation/rules-engine-condition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineCondition.update')
export class AutomationUpdateRulesEngineConditionByIdResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineConditionByIdHandler) {}

  @Mutation('automationUpdateRulesEngineConditionById')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineConditionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineCondition> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
