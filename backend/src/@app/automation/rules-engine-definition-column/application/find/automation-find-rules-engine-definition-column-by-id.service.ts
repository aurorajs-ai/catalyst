/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineDefinitionColumn } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionColumnRepository } from '@app/automation/rules-engine-definition-column/infrastructure/drizzle/automation-drizzle-rules-engine-definition-column.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionColumnByIdService {
  constructor(
    private readonly repository: AutomationDrizzleRulesEngineDefinitionColumnRepository,
  ) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionColumn> {
    const rulesEngineDefinitionColumn = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return rulesEngineDefinitionColumn;
  }
}
