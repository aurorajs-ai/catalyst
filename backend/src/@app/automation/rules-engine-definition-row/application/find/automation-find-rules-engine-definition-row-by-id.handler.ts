/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationRulesEngineDefinitionRow } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/find/automation-find-rules-engine-definition-row-by-id.service.js';
import { AutomationRulesEngineDefinitionRowFieldSchema } from '@app/automation/rules-engine-definition-row/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionRowByIdHandler {
  constructor(
    private readonly findByIdService: AutomationFindRulesEngineDefinitionRowByIdService,
  ) {}

  @Format(AutomationRulesEngineDefinitionRowFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionRow> {
    const rulesEngineDefinitionRow = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineDefinitionRow) {
      throw new NotFoundException(`AutomationRulesEngineDefinitionRow with id: ${id}, not found`);
    }

    return rulesEngineDefinitionRow;
  }
}
