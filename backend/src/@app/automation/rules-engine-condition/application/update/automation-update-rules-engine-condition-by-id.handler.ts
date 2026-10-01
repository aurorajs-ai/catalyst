/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import {
  AutomationRulesEngineCondition,
  AutomationUpdateRulesEngineConditionByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineConditionByIdService } from '@app/automation/rules-engine-condition/application/find/automation-find-rules-engine-condition-by-id.service.js';
import { AutomationUpdateRulesEngineConditionByIdService } from '@app/automation/rules-engine-condition/application/update/automation-update-rules-engine-condition-by-id.service.js';
import { AutomationRulesEngineConditionFieldSchema } from '@app/automation/rules-engine-condition/domain/index.js';
import { AutomationFindRulesEngineFieldByIdService } from '@app/automation/rules-engine-field/index.js';
import { AutomationFindRulesEngineOperatorByIdService } from '@app/automation/rules-engine-operator/index.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/index.js';
import { assertAutomationRulesEngineCondition } from '@app/automation/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineConditionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineConditionByIdService,
    private readonly findByIdService: AutomationFindRulesEngineConditionByIdService,
    /* #region AI customizations */
    private readonly ruleFindByIdService: AutomationFindRulesEngineRuleByIdService,
    private readonly fieldFindByIdService: AutomationFindRulesEngineFieldByIdService,
    private readonly operatorFindByIdService: AutomationFindRulesEngineOperatorByIdService,
    /* #endregion AI customizations */
  ) {}

  @EmitEvent('automation.rulesEngineCondition.updated')
  @ApplySchema({ schema: AutomationRulesEngineConditionFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineConditionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineCondition> {
    const rulesEngineCondition = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineCondition) {
      throw new NotFoundException(
        `AutomationRulesEngineCondition with id: ${payload.id}, not found`,
      );
    }

    /* #region AI customizations */
    // Judged on the row as it will be after the update: the payload overlays the persisted values.
    const fieldId = payload.fieldId ?? rulesEngineCondition.fieldId;
    const operatorId = payload.operatorId ?? rulesEngineCondition.operatorId;
    const [rule, field, operator] = await Promise.all([
      this.ruleFindByIdService.main(rulesEngineCondition.ruleId, {}, handlerMeta),
      this.fieldFindByIdService.main(fieldId, {}, handlerMeta),
      this.operatorFindByIdService.main(operatorId, {}, handlerMeta),
    ]);

    assertAutomationRulesEngineCondition({
      ruleId: rulesEngineCondition.ruleId,
      ruleEntityId: rule?.entityId,
      fieldId,
      fieldEntityId: field?.entityId,
      operator,
      value: payload.value !== undefined ? payload.value : rulesEngineCondition.value,
    });
    /* #endregion AI customizations */

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineCondition);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
