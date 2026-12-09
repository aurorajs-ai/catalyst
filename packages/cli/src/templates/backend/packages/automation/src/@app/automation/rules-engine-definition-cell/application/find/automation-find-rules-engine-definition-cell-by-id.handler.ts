/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCell } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionCellByIdService } from '@app/automation/rules-engine-definition-cell/application/find/automation-find-rules-engine-definition-cell-by-id.service.js';
import { AutomationRulesEngineDefinitionCellFieldSchema } from '@app/automation/rules-engine-definition-cell/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionCellByIdHandler {
  constructor(
    private readonly findByIdService: AutomationFindRulesEngineDefinitionCellByIdService,
  ) {}

  @Format(AutomationRulesEngineDefinitionCellFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionCell> {
    const rulesEngineDefinitionCell = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineDefinitionCell) {
      throw new NotFoundException(`AutomationRulesEngineDefinitionCell with id: ${id}, not found`);
    }

    return rulesEngineDefinitionCell;
  }
}
