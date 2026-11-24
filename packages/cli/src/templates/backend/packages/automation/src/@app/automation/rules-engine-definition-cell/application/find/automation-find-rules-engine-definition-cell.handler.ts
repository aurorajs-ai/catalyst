/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCell } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionCellService } from '@app/automation/rules-engine-definition-cell/application/find/automation-find-rules-engine-definition-cell.service.js';
import { AutomationRulesEngineDefinitionCellFieldSchema } from '@app/automation/rules-engine-definition-cell/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionCellHandler {
  constructor(private readonly findService: AutomationFindRulesEngineDefinitionCellService) {}

  @Format(AutomationRulesEngineDefinitionCellFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionCell> {
    const rulesEngineDefinitionCell = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDefinitionCell) {
      throw new NotFoundException(`AutomationRulesEngineDefinitionCell not found`);
    }

    return rulesEngineDefinitionCell;
  }
}
