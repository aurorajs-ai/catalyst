/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationCreateRulesEngineFieldInput, AutomationRulesEngineField } from '@api/graphql.js';
import { AutomationCreateRulesEngineFieldService } from '@app/automation/rules-engine-field/application/create/automation-create-rules-engine-field.service.js';
import { AutomationFindRulesEngineFieldByIdService } from '@app/automation/rules-engine-field/application/find/automation-find-rules-engine-field-by-id.service.js';
import { AutomationRulesEngineFieldFieldSchema } from '@app/automation/rules-engine-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineFieldHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineFieldService,
    private readonly findByIdService: AutomationFindRulesEngineFieldByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineField.created')
  @ApplySchema({ schema: AutomationRulesEngineFieldFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineFieldInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineField> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
