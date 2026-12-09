/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import {
  AutomationRulesEngineActionType,
  AutomationUpdateRulesEngineActionTypeByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineActionTypeByIdHandler } from '@app/automation/rules-engine-action-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineActionType.update')
export class AutomationUpdateRulesEngineActionTypeByIdResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineActionTypeByIdHandler) {}

  @Mutation('automationUpdateRulesEngineActionTypeById')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineActionTypeByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineActionType> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
