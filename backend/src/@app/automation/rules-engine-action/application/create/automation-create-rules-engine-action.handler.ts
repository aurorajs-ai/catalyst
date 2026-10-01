/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import {
  AutomationCreateRulesEngineActionInput,
  AutomationRulesEngineAction,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineActionService } from '@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.service.js';
import { AutomationFindRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/find/automation-find-rules-engine-action-by-id.service.js';
import { AutomationRulesEngineActionFieldSchema } from '@app/automation/rules-engine-action/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineActionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineActionService,
    private readonly findByIdService: AutomationFindRulesEngineActionByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineAction.created')
  @ApplySchema({ schema: AutomationRulesEngineActionFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineActionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineAction> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
