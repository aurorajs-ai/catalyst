/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-definition.aurora.yaml
 */
import { AutomationRulesEngineDefinition } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDefinitionByIdHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinition.delete')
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
