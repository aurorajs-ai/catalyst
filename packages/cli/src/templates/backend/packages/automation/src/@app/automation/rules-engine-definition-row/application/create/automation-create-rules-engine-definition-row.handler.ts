/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import {
  AutomationCreateRulesEngineDefinitionRowInput,
  AutomationRulesEngineDefinitionRow,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineDefinitionRowService } from '@app/automation/rules-engine-definition-row/application/create/automation-create-rules-engine-definition-row.service.js';
import { AutomationFindRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/find/automation-find-rules-engine-definition-row-by-id.service.js';
import { AutomationRulesEngineDefinitionRowFieldSchema } from '@app/automation/rules-engine-definition-row/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineDefinitionRowHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineDefinitionRowService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionRowByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinitionRow.created')
  @ApplySchema({ schema: AutomationRulesEngineDefinitionRowFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineDefinitionRowInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionRow> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
