/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineDefinitionColumn } from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionColumnByIdService } from '@app/automation/rules-engine-definition-column/application/find/automation-find-rules-engine-definition-column-by-id.service.js';
import { AutomationRulesEngineDefinitionColumnFieldSchema } from '@app/automation/rules-engine-definition-column/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDefinitionColumnByIdHandler {
  constructor(
    private readonly findByIdService: AutomationFindRulesEngineDefinitionColumnByIdService,
  ) {}

  @Format(AutomationRulesEngineDefinitionColumnFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionColumn> {
    const rulesEngineDefinitionColumn = await this.findByIdService.main(
      id,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDefinitionColumn) {
      throw new NotFoundException(
        `AutomationRulesEngineDefinitionColumn with id: ${id}, not found`,
      );
    }

    return rulesEngineDefinitionColumn;
  }
}
