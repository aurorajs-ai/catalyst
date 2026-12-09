import {
  AutomationRulesEngineDefinitionColumnKindEnum,
  type AutomationCreateRulesEngineActionInput,
  type AutomationCreateRulesEngineConditionInput,
  type AutomationCreateRulesEngineDefinitionCellInput,
  type AutomationCreateRulesEngineDefinitionColumnInput,
  type AutomationCreateRulesEngineDefinitionInput,
  type AutomationCreateRulesEngineDefinitionRowInput,
  type AutomationCreateRulesEngineRuleInput,
  type AutomationSaveRulesEngineDefinitionInput,
  type AutomationUpdateRulesEngineDefinitionByIdInput,
  type AutomationUpdateRulesEngineDefinitionCellByIdInput,
  type AutomationUpdateRulesEngineDefinitionColumnByIdInput,
  type AutomationUpdateRulesEngineDefinitionRowByIdInput,
  type AutomationUpdateRulesEngineRuleByIdInput,
} from '@api/graphql.js';
import { Obj } from '@aurorajs.dev/core-back';
import type {
  AutomationRulesEnginePersistedDefinition,
  AutomationRulesEnginePersistedRule,
} from './automation-rules-engine-definition.types.js';

export interface AutomationRulesEngineWritePlanInput {
  desired: AutomationSaveRulesEngineDefinitionInput;
  /** `null` when the definition does not exist yet. */
  persisted: AutomationRulesEnginePersistedDefinition | null;
  /** The rules generated from the persisted rows, with the ids of their conditions and actions. */
  persistedRules: AutomationRulesEnginePersistedRule[];
  /** Derived priority of every row of the entity after the save, by row id. */
  priorities: ReadonlyMap<string, number>;
  /** Position a new definition takes among those of its entity. */
  sortOfNewDefinition: number;
  newId: () => string;
}

/**
 * Everything a save writes, grouped in the order it must run (the handler applies the groups top to
 * bottom): the rules of removed rows go first because their foreign key points at the row; cells go
 * before the rows and columns they reference; a kept rule keeps its id while its conditions and
 * actions are deleted and recreated (design D2).
 */
export interface AutomationRulesEngineWritePlan {
  deleteRules: { id: string; conditionIds: string[]; actionIds: string[] }[];
  deleteCellIds: string[];
  deleteRowIds: string[];
  deleteColumnIds: string[];
  createDefinition: AutomationCreateRulesEngineDefinitionInput | null;
  updateDefinition: AutomationUpdateRulesEngineDefinitionByIdInput | null;
  createColumns: AutomationCreateRulesEngineDefinitionColumnInput[];
  updateColumns: AutomationUpdateRulesEngineDefinitionColumnByIdInput[];
  createRows: AutomationCreateRulesEngineDefinitionRowInput[];
  updateRows: AutomationUpdateRulesEngineDefinitionRowByIdInput[];
  createCells: AutomationCreateRulesEngineDefinitionCellInput[];
  updateCells: AutomationUpdateRulesEngineDefinitionCellByIdInput[];
  deleteConditionIds: string[];
  deleteActionIds: string[];
  createRules: AutomationCreateRulesEngineRuleInput[];
  updateRules: AutomationUpdateRulesEngineRuleByIdInput[];
  createConditions: AutomationCreateRulesEngineConditionInput[];
  createActions: AutomationCreateRulesEngineActionInput[];
}

/**
 * The persistence delta of one stored row (HR-PERSISTENCE-001): only the keys whose value differs,
 * each with its complete value, or `null` when nothing changed. Both sides are normalized by the
 * caller so that "nothing stored" is always `null`.
 */
function delta<T extends Record<string, unknown>>(
  id: string,
  desired: T,
  stored: T,
): ({ id: string } & Partial<T>) | null {
  const changes = Obj.diffAtomic(desired, stored) as Partial<T>;

  return Object.keys(changes).length > 0 ? { id, ...changes } : null;
}

/**
 * Plans the writes that make the stored definition and its generated rules equal the payload. A
 * cell carries `value` or, under a LIST operator, `values`; both sides of the cell delta read
 * `values` as `null` when absent, and the condition a cell generates copies it.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-013
 * @rule BR-AUTOMATION-RULES-ENGINE-030 (the definition write carries its description, and the rules
 * do not)
 * @rule BR-AUTOMATION-RULES-ENGINE-021
 * @rule BR-AUTOMATION-RULES-ENGINE-028 (the row's stop flag is copied to its rule, like `isActive`)
 */
export function automationRulesEngineBuildWritePlan(
  input: AutomationRulesEngineWritePlanInput,
): AutomationRulesEngineWritePlan {
  const { desired, persisted, persistedRules, priorities, newId } = input;
  const plan: AutomationRulesEngineWritePlan = {
    deleteRules: [],
    deleteCellIds: [],
    deleteRowIds: [],
    deleteColumnIds: [],
    createDefinition: null,
    updateDefinition: null,
    createColumns: [],
    updateColumns: [],
    createRows: [],
    updateRows: [],
    createCells: [],
    updateCells: [],
    deleteConditionIds: [],
    deleteActionIds: [],
    createRules: [],
    updateRules: [],
    createConditions: [],
    createActions: [],
  };

  const desiredColumnIds = new Set(desired.columns.map((column) => column.id));
  const desiredRowIds = new Set(desired.rows.map((row) => row.id));
  const storedColumns = new Map((persisted?.columns ?? []).map((column) => [column.id, column]));
  const storedRows = new Map((persisted?.rows ?? []).map((row) => [row.id, row]));

  // Definition
  if (!persisted) {
    plan.createDefinition = {
      id: desired.id,
      entityId: desired.entityId,
      name: desired.name,
      description: desired.description ?? null,
      sort: input.sortOfNewDefinition,
    };
  } else {
    plan.updateDefinition = delta(
      persisted.id,
      { name: desired.name, description: desired.description ?? null },
      { name: persisted.name, description: persisted.description },
    ) as AutomationUpdateRulesEngineDefinitionByIdInput | null;
  }

  // Deletions of what the payload no longer contains
  for (const column of persisted?.columns ?? []) {
    if (!desiredColumnIds.has(column.id)) {
      plan.deleteColumnIds.push(column.id);
    }
  }

  for (const row of persisted?.rows ?? []) {
    const rule = persistedRules.find((candidate) => candidate.definitionRowId === row.id);
    const isRowRemoved = !desiredRowIds.has(row.id);

    if (isRowRemoved) {
      plan.deleteRowIds.push(row.id);

      if (rule) {
        plan.deleteRules.push({
          id: rule.id,
          conditionIds: rule.conditionIds,
          actionIds: rule.actionIds,
        });
      }
    }

    const desiredRow = desired.rows.find((candidate) => candidate.id === row.id);

    for (const cell of row.cells) {
      // The payload holds no cell of a removed column (validation rejects it), so a cell that the
      // payload still carries is kept and every other stored cell goes.
      const isCellKept =
        !isRowRemoved &&
        desiredRow!.cells.some((candidate) => candidate.columnId === cell.columnId);

      if (!isCellKept) {
        plan.deleteCellIds.push(cell.id);
      }
    }
  }

  // Columns
  desired.columns.forEach((column, index) => {
    const stored = storedColumns.get(column.id);
    const next = {
      sort: index,
      fieldId: column.fieldId ?? null,
      operatorId: column.operatorId ?? null,
      actionTypeId: column.actionTypeId ?? null,
      allowedValues: column.allowedValues ?? null,
    };

    if (!stored) {
      plan.createColumns.push({
        id: column.id,
        definitionId: desired.id,
        kind: column.kind,
        ...next,
      });

      return;
    }

    const columnDelta = delta(column.id, next, {
      sort: stored.sort,
      fieldId: stored.fieldId,
      operatorId: stored.operatorId,
      actionTypeId: stored.actionTypeId,
      allowedValues: stored.allowedValues,
    });

    if (columnDelta) {
      plan.updateColumns.push(columnDelta);
    }
  });

  // Rows, cells and the rule each row generates
  const actionColumns = desired.columns.filter(
    (column) => column.kind === AutomationRulesEngineDefinitionColumnKindEnum.ACTION,
  );

  desired.rows.forEach((row, rowIndex) => {
    const storedRow = storedRows.get(row.id);
    const storedRule = storedRow
      ? persistedRules.find((candidate) => candidate.definitionRowId === row.id)
      : undefined;

    if (!storedRow) {
      plan.createRows.push({
        id: row.id,
        definitionId: desired.id,
        sort: rowIndex,
        isActive: row.isActive,
        isStopsEvaluation: row.isStopsEvaluation,
      });
    } else {
      const rowDelta = delta(
        row.id,
        { sort: rowIndex, isActive: row.isActive, isStopsEvaluation: row.isStopsEvaluation },
        {
          sort: storedRow.sort,
          isActive: storedRow.isActive,
          isStopsEvaluation: storedRow.isStopsEvaluation,
        },
      );

      if (rowDelta) {
        plan.updateRows.push(rowDelta);
      }
    }

    for (const cell of row.cells) {
      const storedCell = storedRow?.cells.find((candidate) => candidate.columnId === cell.columnId);
      const next = {
        value: cell.value ?? null,
        values: cell.values ?? null,
        parameters: cell.parameters ?? null,
      };

      if (!storedCell) {
        plan.createCells.push({
          id: newId(),
          definitionRowId: row.id,
          columnId: cell.columnId,
          ...next,
        });

        continue;
      }

      const cellDelta = delta(storedCell.id, next, {
        value: storedCell.value,
        values: storedCell.values ?? null,
        parameters: storedCell.parameters ?? null,
      });

      if (cellDelta) {
        plan.updateCells.push(cellDelta);
      }
    }

    // The rule: stable id for a kept row, a new one otherwise
    const ruleFields = {
      name: desired.name,
      priority: priorities.get(row.id)!,
      isActive: row.isActive,
      isStopsEvaluation: row.isStopsEvaluation,
    };
    let ruleId: string;

    if (storedRule) {
      ruleId = storedRule.id;
      plan.deleteConditionIds.push(...storedRule.conditionIds);
      plan.deleteActionIds.push(...storedRule.actionIds);

      const ruleDelta = delta(storedRule.id, ruleFields, {
        name: storedRule.name,
        priority: storedRule.priority,
        isActive: storedRule.isActive,
        isStopsEvaluation: storedRule.isStopsEvaluation,
      });

      if (ruleDelta) {
        plan.updateRules.push(ruleDelta);
      }
    } else {
      ruleId = newId();
      plan.createRules.push({
        id: ruleId,
        entityId: desired.entityId,
        definitionId: desired.id,
        definitionRowId: row.id,
        ...ruleFields,
      });
    }

    // One condition per present condition cell, one action per present action cell
    for (const column of desired.columns) {
      const cell = row.cells.find((candidate) => candidate.columnId === column.id);

      if (!cell) {
        continue;
      }

      if (column.kind === AutomationRulesEngineDefinitionColumnKindEnum.CONDITION) {
        plan.createConditions.push({
          id: newId(),
          ruleId,
          fieldId: column.fieldId!,
          operatorId: column.operatorId!,
          value: cell.value ?? null,
          values: cell.values ?? null,
        });
      } else {
        plan.createActions.push({
          id: newId(),
          ruleId,
          actionTypeId: column.actionTypeId!,
          parameters: cell.parameters ?? null,
          sort: actionColumns.indexOf(column),
        });
      }
    }
  });

  return plan;
}
