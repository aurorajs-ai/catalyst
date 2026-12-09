/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the payload is
 * AutomationReorderRulesEngineDefinitionInput (the scaffold takes an update-by-id payload).
 */
import { AutomationReorderRulesEngineDefinitionInput } from '@api/graphql.js';
import { AutomationReorderRulesEngineDefinitionHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinition.update')
export class AutomationReorderRulesEngineDefinitionResolver {
  constructor(private readonly handler: AutomationReorderRulesEngineDefinitionHandler) {}

  @Mutation('automationReorderRulesEngineDefinition')
  async main(
    @Args('payload') payload: AutomationReorderRulesEngineDefinitionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
