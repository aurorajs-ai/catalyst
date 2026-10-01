/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import {
  AutomationRulesEngineAction,
  AutomationUpdateRulesEngineActionByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineActionByIdHandler } from '@app/automation/rules-engine-action/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineAction.update')
export class AutomationUpdateRulesEngineActionByIdResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineActionByIdHandler) {}

  @Mutation('automationUpdateRulesEngineActionById')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineActionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineAction> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
