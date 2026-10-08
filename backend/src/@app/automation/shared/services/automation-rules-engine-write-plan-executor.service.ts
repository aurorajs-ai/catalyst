// Leaf imports, not the module barrels: handlers of this BC import the `shared` barrel that exports
// this service, so a barrel back into a generated module closes a cycle the moment one of that
// module's handlers imports `shared`, and Nest's injection then breaks at boot.
import { AutomationCreateRulesEngineActionService } from '@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.service.js';
import { AutomationDeleteRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/delete/automation-delete-rules-engine-action-by-id.service.js';
import { AutomationCreateRulesEngineConditionService } from '@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.service.js';
import { AutomationDeleteRulesEngineConditionByIdService } from '@app/automation/rules-engine-condition/application/delete/automation-delete-rules-engine-condition-by-id.service.js';
import { AutomationCreateRulesEngineDefinitionCellService } from '@app/automation/rules-engine-definition-cell/application/create/automation-create-rules-engine-definition-cell.service.js';
import { AutomationDeleteRulesEngineDefinitionCellByIdService } from '@app/automation/rules-engine-definition-cell/application/delete/automation-delete-rules-engine-definition-cell-by-id.service.js';
import { AutomationUpdateRulesEngineDefinitionCellByIdService } from '@app/automation/rules-engine-definition-cell/application/update/automation-update-rules-engine-definition-cell-by-id.service.js';
import { AutomationCreateRulesEngineDefinitionColumnService } from '@app/automation/rules-engine-definition-column/application/create/automation-create-rules-engine-definition-column.service.js';
import { AutomationDeleteRulesEngineDefinitionColumnByIdService } from '@app/automation/rules-engine-definition-column/application/delete/automation-delete-rules-engine-definition-column-by-id.service.js';
import { AutomationUpdateRulesEngineDefinitionColumnByIdService } from '@app/automation/rules-engine-definition-column/application/update/automation-update-rules-engine-definition-column-by-id.service.js';
import { AutomationCreateRulesEngineDefinitionRowService } from '@app/automation/rules-engine-definition-row/application/create/automation-create-rules-engine-definition-row.service.js';
import { AutomationDeleteRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/delete/automation-delete-rules-engine-definition-row-by-id.service.js';
import { AutomationUpdateRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/update/automation-update-rules-engine-definition-row-by-id.service.js';
import { AutomationCreateRulesEngineDefinitionService } from '@app/automation/rules-engine-definition/application/create/automation-create-rules-engine-definition.service.js';
import { AutomationUpdateRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/update/automation-update-rules-engine-definition-by-id.service.js';
import { AutomationCreateRulesEngineRuleService } from '@app/automation/rules-engine-rule/application/create/automation-create-rules-engine-rule.service.js';
import { AutomationDeleteRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/delete/automation-delete-rules-engine-rule-by-id.service.js';
import { AutomationUpdateRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/update/automation-update-rules-engine-rule-by-id.service.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { AutomationRulesEngineWritePlan } from '../functions/automation-rules-engine-write-plan.function.js';

/**
 * The only writer of rules, conditions and actions (design D9): applies a save's write plan through
 * the generated application services. The caller owns the transaction and passes its handler meta,
 * which every write forwards, so the whole plan commits or rolls back together; a failing write
 * rejects and the remaining ones never run.
 */
@Injectable()
export class AutomationRulesEngineWritePlanExecutorService {
  constructor(
    private readonly createDefinitionService: AutomationCreateRulesEngineDefinitionService,
    private readonly updateDefinitionByIdService: AutomationUpdateRulesEngineDefinitionByIdService,
    private readonly createColumnService: AutomationCreateRulesEngineDefinitionColumnService,
    private readonly updateColumnByIdService: AutomationUpdateRulesEngineDefinitionColumnByIdService,
    private readonly deleteColumnByIdService: AutomationDeleteRulesEngineDefinitionColumnByIdService,
    private readonly createRowService: AutomationCreateRulesEngineDefinitionRowService,
    private readonly updateRowByIdService: AutomationUpdateRulesEngineDefinitionRowByIdService,
    private readonly deleteRowByIdService: AutomationDeleteRulesEngineDefinitionRowByIdService,
    private readonly createCellService: AutomationCreateRulesEngineDefinitionCellService,
    private readonly updateCellByIdService: AutomationUpdateRulesEngineDefinitionCellByIdService,
    private readonly deleteCellByIdService: AutomationDeleteRulesEngineDefinitionCellByIdService,
    private readonly createRuleService: AutomationCreateRulesEngineRuleService,
    private readonly updateRuleByIdService: AutomationUpdateRulesEngineRuleByIdService,
    private readonly deleteRuleByIdService: AutomationDeleteRulesEngineRuleByIdService,
    private readonly createConditionService: AutomationCreateRulesEngineConditionService,
    private readonly deleteConditionByIdService: AutomationDeleteRulesEngineConditionByIdService,
    private readonly createActionService: AutomationCreateRulesEngineActionService,
    private readonly deleteActionByIdService: AutomationDeleteRulesEngineActionByIdService,
  ) {}

  async main(plan: AutomationRulesEngineWritePlan, handlerMeta: HandlerMeta): Promise<void> {
    // The rule of a removed row goes first: its foreign key points at the row.
    for (const rule of plan.deleteRules) {
      for (const id of rule.conditionIds) {
        await this.deleteConditionByIdService.main(id, undefined, handlerMeta);
      }

      for (const id of rule.actionIds) {
        await this.deleteActionByIdService.main(id, undefined, handlerMeta);
      }

      await this.deleteRuleByIdService.main(rule.id, undefined, handlerMeta);
    }

    // Cells reference both rows and columns, so they go before either.
    for (const id of plan.deleteCellIds) {
      await this.deleteCellByIdService.main(id, undefined, handlerMeta);
    }

    for (const id of plan.deleteRowIds) {
      await this.deleteRowByIdService.main(id, undefined, handlerMeta);
    }

    for (const id of plan.deleteColumnIds) {
      await this.deleteColumnByIdService.main(id, undefined, handlerMeta);
    }

    if (plan.createDefinition) {
      await this.createDefinitionService.main(plan.createDefinition, handlerMeta);
    }

    if (plan.updateDefinition) {
      await this.updateDefinitionByIdService.main(plan.updateDefinition, undefined, handlerMeta);
    }

    for (const column of plan.createColumns) {
      await this.createColumnService.main(column, handlerMeta);
    }

    for (const column of plan.updateColumns) {
      await this.updateColumnByIdService.main(column, undefined, handlerMeta);
    }

    for (const row of plan.createRows) {
      await this.createRowService.main(row, handlerMeta);
    }

    for (const row of plan.updateRows) {
      await this.updateRowByIdService.main(row, undefined, handlerMeta);
    }

    for (const cell of plan.createCells) {
      await this.createCellService.main(cell, handlerMeta);
    }

    for (const cell of plan.updateCells) {
      await this.updateCellByIdService.main(cell, undefined, handlerMeta);
    }

    // A kept rule keeps its id; its conditions and actions are recreated from the cells.
    for (const id of plan.deleteConditionIds) {
      await this.deleteConditionByIdService.main(id, undefined, handlerMeta);
    }

    for (const id of plan.deleteActionIds) {
      await this.deleteActionByIdService.main(id, undefined, handlerMeta);
    }

    for (const rule of plan.updateRules) {
      await this.updateRuleByIdService.main(rule, undefined, handlerMeta);
    }

    for (const rule of plan.createRules) {
      await this.createRuleService.main(rule, handlerMeta);
    }

    for (const condition of plan.createConditions) {
      await this.createConditionService.main(condition, handlerMeta);
    }

    for (const action of plan.createActions) {
      await this.createActionService.main(action, handlerMeta);
    }
  }
}
