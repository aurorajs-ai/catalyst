/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import {
  AutomationCreateRulesEngineDefinitionColumnInput,
  AutomationRulesEngineDefinitionColumn,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineDefinitionColumnService } from '@app/automation/rules-engine-definition-column/application/create/automation-create-rules-engine-definition-column.service.js';
import { AutomationFindRulesEngineDefinitionColumnByIdService } from '@app/automation/rules-engine-definition-column/application/find/automation-find-rules-engine-definition-column-by-id.service.js';
import { AutomationRulesEngineDefinitionColumnFieldSchema } from '@app/automation/rules-engine-definition-column/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineDefinitionColumnHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineDefinitionColumnService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionColumnByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinitionColumn.created')
  @ApplySchema({ schema: AutomationRulesEngineDefinitionColumnFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineDefinitionColumnInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionColumn> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
