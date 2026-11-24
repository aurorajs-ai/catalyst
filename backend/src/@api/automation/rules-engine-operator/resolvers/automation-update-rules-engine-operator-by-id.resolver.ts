/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import {
  AutomationRulesEngineOperator,
  AutomationUpdateRulesEngineOperatorByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineOperatorByIdHandler } from '@app/automation/rules-engine-operator/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineOperator.update')
export class AutomationUpdateRulesEngineOperatorByIdResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineOperatorByIdHandler) {}

  @Mutation('automationUpdateRulesEngineOperatorById')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineOperatorByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineOperator> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
