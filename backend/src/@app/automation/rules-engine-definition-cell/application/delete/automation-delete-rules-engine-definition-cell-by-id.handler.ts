/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCell } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDefinitionCellByIdService } from '@app/automation/rules-engine-definition-cell/application/delete/automation-delete-rules-engine-definition-cell-by-id.service.js';
import { AutomationFindRulesEngineDefinitionCellByIdService } from '@app/automation/rules-engine-definition-cell/application/find/automation-find-rules-engine-definition-cell-by-id.service.js';
import { AutomationRulesEngineDefinitionCellFieldSchema } from '@app/automation/rules-engine-definition-cell/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineDefinitionCellByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineDefinitionCellByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionCellByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinitionCell.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return rulesEngineDefinitionCell;
  }
}
