/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCell } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionCellRepository } from '@app/automation/rules-engine-definition-cell/infrastructure/drizzle/automation-drizzle-rules-engine-definition-cell.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionCellService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionCellRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionCell> {
    const rulesEngineDefinitionCell = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rulesEngineDefinitionCell;
  }
}
