/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCell } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionCellRepository } from '@app/automation/rules-engine-definition-cell/infrastructure/drizzle/automation-drizzle-rules-engine-definition-cell.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateRulesEngineDefinitionCellsService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionCellRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<AutomationRulesEngineDefinitionCell>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
