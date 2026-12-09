/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import {
  AutomationCreateRulesEngineActionTypeInput,
  AutomationRulesEngineActionType,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineActionTypeService } from '@app/automation/rules-engine-action-type/application/create/automation-create-rules-engine-action-type.service.js';
import { AutomationFindRulesEngineActionTypeByIdService } from '@app/automation/rules-engine-action-type/application/find/automation-find-rules-engine-action-type-by-id.service.js';
import { AutomationRulesEngineActionTypeFieldSchema } from '@app/automation/rules-engine-action-type/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineActionTypeHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineActionTypeService,
    private readonly findByIdService: AutomationFindRulesEngineActionTypeByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineActionType.created')
  @ApplySchema({ schema: AutomationRulesEngineActionTypeFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineActionTypeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineActionType> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
