/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import {
  AutomationCreateRulesEngineActionInput,
  AutomationRulesEngineAction,
} from '@api/graphql.js';
import { AutomationFindRulesEngineActionTypeByIdService } from '@app/automation/rules-engine-action-type/index.js';
import { AutomationCreateRulesEngineActionService } from '@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.service.js';
import { AutomationFindRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/find/automation-find-rules-engine-action-by-id.service.js';
import { AutomationRulesEngineActionFieldSchema } from '@app/automation/rules-engine-action/domain/index.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/index.js';
import { automationStateMachineBadRequest } from '@app/automation/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineActionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineActionService,
    private readonly findByIdService: AutomationFindRulesEngineActionByIdService,
    /* #region AI customizations */
    private readonly ruleFindByIdService: AutomationFindRulesEngineRuleByIdService,
    private readonly actionTypeFindByIdService: AutomationFindRulesEngineActionTypeByIdService,
    /* #endregion AI customizations */
  ) {}

  @EmitEvent('automation.rulesEngineAction.created')
  @ApplySchema({ schema: AutomationRulesEngineActionFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineActionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineAction> {
    /* #region AI customizations */
    const [rule, actionType] = await Promise.all([
      this.ruleFindByIdService.main(payload.ruleId, {}, handlerMeta),
      this.actionTypeFindByIdService.main(payload.actionTypeId, {}, handlerMeta),
    ]);

    if (actionType?.entityId !== rule?.entityId) {
      throw automationStateMachineBadRequest(
        'rulesEngineActionTypeForeign',
        `Action type ${payload.actionTypeId} does not belong to the entity of rule ${payload.ruleId}`,
        { actionTypeId: payload.actionTypeId, ruleId: payload.ruleId },
      );
    }
    /* #endregion AI customizations */

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
