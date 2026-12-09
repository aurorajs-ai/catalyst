/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineDefinitionColumn } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionColumnService } from '@app/automation/rules-engine-definition-column/application/find/automation-find-rules-engine-definition-column.service.js';
import { AutomationRulesEngineDefinitionColumnFieldSchema } from '@app/automation/rules-engine-definition-column/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionColumnHandler {
  constructor(private readonly findService: AutomationFindRulesEngineDefinitionColumnService) {}

  @Format(AutomationRulesEngineDefinitionColumnFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionColumn> {
    const rulesEngineDefinitionColumn = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDefinitionColumn) {
      throw new NotFoundException(`AutomationRulesEngineDefinitionColumn not found`);
    }

    return rulesEngineDefinitionColumn;
  }
}
