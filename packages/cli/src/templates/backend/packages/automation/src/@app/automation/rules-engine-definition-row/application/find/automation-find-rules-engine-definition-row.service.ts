/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationRulesEngineDefinitionRow } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionRowRepository } from '@app/automation/rules-engine-definition-row/infrastructure/drizzle/automation-drizzle-rules-engine-definition-row.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionRowService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionRowRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionRow> {
    const rulesEngineDefinitionRow = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rulesEngineDefinitionRow;
  }
}
