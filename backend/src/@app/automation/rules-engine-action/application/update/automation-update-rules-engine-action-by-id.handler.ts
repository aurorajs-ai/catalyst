/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import {
  AutomationRulesEngineAction,
  AutomationUpdateRulesEngineActionByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineActionTypeByIdService } from '@app/automation/rules-engine-action-type/index.js';
import { AutomationFindRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/find/automation-find-rules-engine-action-by-id.service.js';
import { AutomationUpdateRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/update/automation-update-rules-engine-action-by-id.service.js';
import { AutomationRulesEngineActionFieldSchema } from '@app/automation/rules-engine-action/domain/index.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/index.js';
import { automationStateMachineBadRequest } from '@app/automation/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineActionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineActionByIdService,
    private readonly findByIdService: AutomationFindRulesEngineActionByIdService,
    /* #region AI customizations */
    private readonly ruleFindByIdService: AutomationFindRulesEngineRuleByIdService,
    private readonly actionTypeFindByIdService: AutomationFindRulesEngineActionTypeByIdService,
    /* #endregion AI customizations */
  ) {}

  @EmitEvent('automation.rulesEngineAction.updated')
  @ApplySchema({ schema: AutomationRulesEngineActionFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineActionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineAction> {
    const rulesEngineAction = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!rulesEngineAction) {
      throw new NotFoundException(`AutomationRulesEngineAction with id: ${payload.id}, not found`);
    }

    /* #region AI customizations */
    // Judged on the row as it will be after the update: the payload overlays the persisted type.
    const actionTypeId = payload.actionTypeId ?? rulesEngineAction.actionTypeId;
    const [rule, actionType] = await Promise.all([
      this.ruleFindByIdService.main(rulesEngineAction.ruleId, {}, handlerMeta),
      this.actionTypeFindByIdService.main(actionTypeId, {}, handlerMeta),
    ]);

    if (actionType?.entityId !== rule?.entityId) {
      throw automationStateMachineBadRequest(
        'rulesEngineActionTypeForeign',
        `Action type ${actionTypeId} does not belong to the entity of rule ${rulesEngineAction.ruleId}`,
        { actionTypeId, ruleId: rulesEngineAction.ruleId },
      );
    }
    /* #endregion AI customizations */

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineAction);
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
