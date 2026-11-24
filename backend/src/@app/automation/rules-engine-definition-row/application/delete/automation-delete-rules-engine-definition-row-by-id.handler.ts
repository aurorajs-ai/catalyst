/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationRulesEngineDefinitionRow } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/delete/automation-delete-rules-engine-definition-row-by-id.service.js';
import { AutomationFindRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/find/automation-find-rules-engine-definition-row-by-id.service.js';
import { AutomationRulesEngineDefinitionRowFieldSchema } from '@app/automation/rules-engine-definition-row/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineDefinitionRowByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineDefinitionRowByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionRowByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinitionRow.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return rulesEngineDefinitionRow;
  }
}
