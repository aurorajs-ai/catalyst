/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import {
  AutomationCreateRulesEngineConditionInput,
  AutomationRulesEngineCondition,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineConditionService } from '@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.service.js';
import { AutomationFindRulesEngineConditionByIdService } from '@app/automation/rules-engine-condition/application/find/automation-find-rules-engine-condition-by-id.service.js';
import { AutomationRulesEngineConditionFieldSchema } from '@app/automation/rules-engine-condition/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineConditionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineConditionService,
    private readonly findByIdService: AutomationFindRulesEngineConditionByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineCondition.created')
  @ApplySchema({ schema: AutomationRulesEngineConditionFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineConditionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineCondition> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
