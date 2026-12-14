/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import {
  AutomationCreateRulesEngineDecisionInput,
  AutomationRulesEngineDecision,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineDecisionService } from '@app/automation/rules-engine-decision/application/create/automation-create-rules-engine-decision.service.js';
import { AutomationFindRulesEngineDecisionByIdService } from '@app/automation/rules-engine-decision/application/find/automation-find-rules-engine-decision-by-id.service.js';
import { AutomationRulesEngineDecisionFieldSchema } from '@app/automation/rules-engine-decision/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineDecisionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineDecisionService,
    private readonly findByIdService: AutomationFindRulesEngineDecisionByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDecision.created')
  @ApplySchema({ schema: AutomationRulesEngineDecisionFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineDecisionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDecision> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
