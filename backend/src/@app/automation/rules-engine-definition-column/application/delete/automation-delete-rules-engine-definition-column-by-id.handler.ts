/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineDefinitionColumn } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDefinitionColumnByIdService } from '@app/automation/rules-engine-definition-column/application/delete/automation-delete-rules-engine-definition-column-by-id.service.js';
import { AutomationFindRulesEngineDefinitionColumnByIdService } from '@app/automation/rules-engine-definition-column/application/find/automation-find-rules-engine-definition-column-by-id.service.js';
import { AutomationRulesEngineDefinitionColumnFieldSchema } from '@app/automation/rules-engine-definition-column/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineDefinitionColumnByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineDefinitionColumnByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionColumnByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinitionColumn.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return rulesEngineDefinitionColumn;
  }
}
