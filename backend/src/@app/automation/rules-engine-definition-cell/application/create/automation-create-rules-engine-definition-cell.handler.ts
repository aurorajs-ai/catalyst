/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import {
  AutomationCreateRulesEngineDefinitionCellInput,
  AutomationRulesEngineDefinitionCell,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineDefinitionCellService } from '@app/automation/rules-engine-definition-cell/application/create/automation-create-rules-engine-definition-cell.service.js';
import { AutomationFindRulesEngineDefinitionCellByIdService } from '@app/automation/rules-engine-definition-cell/application/find/automation-find-rules-engine-definition-cell-by-id.service.js';
import { AutomationRulesEngineDefinitionCellFieldSchema } from '@app/automation/rules-engine-definition-cell/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineDefinitionCellHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineDefinitionCellService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionCellByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinitionCell.created')
  @ApplySchema({ schema: AutomationRulesEngineDefinitionCellFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineDefinitionCellInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionCell> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
