/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-definition-row.aurora.yaml
 */
import { AutomationUpdateRulesEngineDefinitionRowByIdInput } from '@api/graphql.js';
import { AutomationReorderRulesEngineDefinitionRowHandler } from '@app/automation/rules-engine-definition-row/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinitionRow.update')
export class AutomationReorderRulesEngineDefinitionRowResolver {
  constructor(private readonly handler: AutomationReorderRulesEngineDefinitionRowHandler) {}

  @Mutation('automationReorderRulesEngineDefinitionRow')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineDefinitionRowByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
