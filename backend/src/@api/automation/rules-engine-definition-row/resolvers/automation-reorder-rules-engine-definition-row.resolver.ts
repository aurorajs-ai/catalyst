/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the payload is
 * AutomationReorderRulesEngineDefinitionRowInput (the scaffold takes an update-by-id payload).
 */
import { AutomationReorderRulesEngineDefinitionRowInput } from '@api/graphql.js';
import { AutomationReorderRulesEngineDefinitionRowHandler } from '@app/automation/rules-engine-definition-row/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinitionRow.update')
export class AutomationReorderRulesEngineDefinitionRowResolver {
  constructor(private readonly handler: AutomationReorderRulesEngineDefinitionRowHandler) {}

  @Mutation('automationReorderRulesEngineDefinitionRow')
  async main(
    @Args('payload') payload: AutomationReorderRulesEngineDefinitionRowInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
