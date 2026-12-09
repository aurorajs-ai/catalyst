/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: @Auth is `automation.rulesEngineDefinition.update`,
 * not the generated `.delete`, so deleting stays a structure operation (design D10).
 */
import { AutomationRulesEngineDefinition } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDefinitionByIdHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinition.update')
export class AutomationDeleteRulesEngineDefinitionByIdResolver {
  constructor(private readonly handler: AutomationDeleteRulesEngineDefinitionByIdHandler) {}

  @Mutation('automationDeleteRulesEngineDefinitionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDefinition> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
