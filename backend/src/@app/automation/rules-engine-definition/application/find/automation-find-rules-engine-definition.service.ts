/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationRulesEngineDefinition } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionRepository } from '@app/automation/rules-engine-definition/infrastructure/drizzle/automation-drizzle-rules-engine-definition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinition> {
    const rulesEngineDefinition = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rulesEngineDefinition;
  }
}
