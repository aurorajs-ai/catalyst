/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationCreateRulesEngineRuleInput, AutomationRulesEngineRule } from '@api/graphql.js';
import { AutomationCreateRulesEngineRuleService } from '@app/automation/rules-engine-rule/application/create/automation-create-rules-engine-rule.service.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/find/automation-find-rules-engine-rule-by-id.service.js';
import { AutomationRulesEngineRuleFieldSchema } from '@app/automation/rules-engine-rule/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineRuleHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineRuleService,
    private readonly findByIdService: AutomationFindRulesEngineRuleByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineRule.created')
  @ApplySchema({ schema: AutomationRulesEngineRuleFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineRuleInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineRule> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
