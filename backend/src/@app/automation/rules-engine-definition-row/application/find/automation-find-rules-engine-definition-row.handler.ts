/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationRulesEngineDefinitionRow } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionRowService } from '@app/automation/rules-engine-definition-row/application/find/automation-find-rules-engine-definition-row.service.js';
import { AutomationRulesEngineDefinitionRowFieldSchema } from '@app/automation/rules-engine-definition-row/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionRowHandler {
  constructor(private readonly findService: AutomationFindRulesEngineDefinitionRowService) {}

  @Format(AutomationRulesEngineDefinitionRowFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionRow> {
    const rulesEngineDefinitionRow = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDefinitionRow) {
      throw new NotFoundException(`AutomationRulesEngineDefinitionRow not found`);
    }

    return rulesEngineDefinitionRow;
  }
}
