/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import {
  AutomationCreateRulesEngineConditionInput,
  AutomationRulesEngineCondition,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineConditionService } from '@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.service.js';
import { AutomationFindRulesEngineConditionByIdService } from '@app/automation/rules-engine-condition/application/find/automation-find-rules-engine-condition-by-id.service.js';
import { AutomationRulesEngineConditionFieldSchema } from '@app/automation/rules-engine-condition/domain/index.js';
import { AutomationFindRulesEngineFieldByIdService } from '@app/automation/rules-engine-field/index.js';
import { AutomationFindRulesEngineOperatorByIdService } from '@app/automation/rules-engine-operator/index.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/index.js';
import { assertAutomationRulesEngineCondition } from '@app/automation/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineConditionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineConditionService,
    private readonly findByIdService: AutomationFindRulesEngineConditionByIdService,
    /* #region AI customizations */
    private readonly ruleFindByIdService: AutomationFindRulesEngineRuleByIdService,
    private readonly fieldFindByIdService: AutomationFindRulesEngineFieldByIdService,
    private readonly operatorFindByIdService: AutomationFindRulesEngineOperatorByIdService,
    /* #endregion AI customizations */
  ) {}

  @EmitEvent('automation.rulesEngineCondition.created')
  @ApplySchema({ schema: AutomationRulesEngineConditionFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineConditionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineCondition> {
    /* #region AI customizations */
    const [rule, field, operator] = await Promise.all([
      this.ruleFindByIdService.main(payload.ruleId, {}, handlerMeta),
      this.fieldFindByIdService.main(payload.fieldId, {}, handlerMeta),
      this.operatorFindByIdService.main(payload.operatorId, {}, handlerMeta),
    ]);

    // @rule BR-AUTOMATION-RULES-ENGINE-023
    assertAutomationRulesEngineCondition({
      ruleId: payload.ruleId,
      ruleEntityId: rule?.entityId,
      fieldId: payload.fieldId,
      fieldEntityId: field?.entityId,
      operator,
      value: payload.value,
      values: payload.values,
    });
    /* #endregion AI customizations */

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
