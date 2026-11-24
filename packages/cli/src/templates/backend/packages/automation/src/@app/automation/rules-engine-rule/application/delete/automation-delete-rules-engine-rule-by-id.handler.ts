/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationRulesEngineRule } from '@api/graphql.js';
import { AutomationDeleteRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/delete/automation-delete-rules-engine-action-by-id.service.js';
import { AutomationGetRulesEngineActionsService } from '@app/automation/rules-engine-action/application/get/automation-get-rules-engine-actions.service.js';
import { AutomationDeleteRulesEngineConditionByIdService } from '@app/automation/rules-engine-condition/application/delete/automation-delete-rules-engine-condition-by-id.service.js';
import { AutomationGetRulesEngineConditionsService } from '@app/automation/rules-engine-condition/application/get/automation-get-rules-engine-conditions.service.js';
import { AutomationDeleteRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/delete/automation-delete-rules-engine-rule-by-id.service.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/find/automation-find-rules-engine-rule-by-id.service.js';
import { AutomationRulesEngineRuleFieldSchema } from '@app/automation/rules-engine-rule/domain/index.js';
import {
  DRIZZLE_CONNECTION,
  EmitEvent,
  Format,
  HandlerMeta,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineRuleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineRuleByIdService,
    private readonly findByIdService: AutomationFindRulesEngineRuleByIdService,
    /* #region AI customizations */
    // Direct service imports, not the module barrels: the condition and action handlers import the
    // rule barrel, and a barrel in both directions is a cycle that breaks Nest's injection at boot.
    private readonly getConditionsService: AutomationGetRulesEngineConditionsService,
    private readonly deleteConditionByIdService: AutomationDeleteRulesEngineConditionByIdService,
    private readonly getActionsService: AutomationGetRulesEngineActionsService,
    private readonly deleteActionByIdService: AutomationDeleteRulesEngineActionByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    /* #endregion AI customizations */
  ) {}

  @EmitEvent('automation.rulesEngineRule.deleted')
  @Format(AutomationRulesEngineRuleFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineRule> {
    const rulesEngineRule = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineRule) {
      throw new NotFoundException(`AutomationRulesEngineRule with id: ${id}, not found`);
    }

    /* #region AI customizations */
    // The YAML has no cascade option and the children's foreign keys would reject the generated
    // delete, so the conditions and actions go first, all in the same transaction as the rule.
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const children: QueryStatement = { where: { ruleId: { eq: id } } };

      const conditions = await this.getConditionsService.main(children, {}, txHandlerMeta);

      for (const condition of conditions) {
        await this.deleteConditionByIdService.main(condition.id, undefined, txHandlerMeta);
      }

      const actions = await this.getActionsService.main(children, {}, txHandlerMeta);

      for (const action of actions) {
        await this.deleteActionByIdService.main(action.id, undefined, txHandlerMeta);
      }

      await this.deleteByIdService.main(id, constraint, txHandlerMeta);
    });
    /* #endregion AI customizations */

    return rulesEngineRule;
  }
}
