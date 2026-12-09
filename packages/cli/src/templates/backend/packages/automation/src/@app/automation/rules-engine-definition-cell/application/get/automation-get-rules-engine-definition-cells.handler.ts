/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCell } from '@api/graphql.js';
import { AutomationGetRulesEngineDefinitionCellsService } from '@app/automation/rules-engine-definition-cell/application/get/automation-get-rules-engine-definition-cells.service.js';
import { AutomationRulesEngineDefinitionCellFieldSchema } from '@app/automation/rules-engine-definition-cell/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineDefinitionCellsHandler {
  constructor(private readonly getService: AutomationGetRulesEngineDefinitionCellsService) {}

  @Format(AutomationRulesEngineDefinitionCellFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionCell[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
