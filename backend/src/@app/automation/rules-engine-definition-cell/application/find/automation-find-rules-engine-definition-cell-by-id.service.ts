/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCell } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionCellRepository } from '@app/automation/rules-engine-definition-cell/infrastructure/drizzle/automation-drizzle-rules-engine-definition-cell.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionCellByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionCellRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionCell> {
    const rulesEngineDefinitionCell = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return rulesEngineDefinitionCell;
  }
}
