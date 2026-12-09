import type { AutomationSaveRulesEngineDefinitionInput } from '@api/graphql.js';
import { isDeepStrictEqual } from 'node:util';
import type {
  AutomationRulesEnginePersistedColumn,
  AutomationRulesEnginePersistedDefinition,
  AutomationRulesEnginePersistedRow,
} from './automation-rules-engine-definition.types.js';

/** Definition name and description, columns, their order and the definition order; creating and deleting it. */
export const AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION =
  'automation.rulesEngineDefinition.update';

/** Rows, their active flag and order, and their cells. */
export const AUTOMATION_RULES_ENGINE_ROWS_PERMISSION = 'automation.rulesEngineDefinitionRow.update';

/** Which of the two permissions a save needs: one flag per part it changes. */
export interface AutomationRulesEngineDefinitionPermissionParts {
  structure: boolean;
  rows: boolean;
}

type DesiredColumn = AutomationSaveRulesEngineDefinitionInput['columns'][number];
type DesiredRow = AutomationSaveRulesEngineDefinitionInput['rows'][number];

/** `undefined` and `null` both mean "nothing stored"; anything else compares by deep equality. */
function sameValue(first: unknown, second: unknown): boolean {
  return isDeepStrictEqual(first ?? null, second ?? null);
}

function columnChanged(
  persisted: AutomationRulesEnginePersistedColumn,
  desired: DesiredColumn,
): boolean {
  return (
    persisted.kind !== desired.kind ||
    !sameValue(persisted.fieldId, desired.fieldId) ||
    !sameValue(persisted.operatorId, desired.operatorId) ||
    !sameValue(persisted.actionTypeId, desired.actionTypeId) ||
    !sameValue(persisted.allowedValues, desired.allowedValues)
  );
}

/**
 * @rule BR-AUTOMATION-RULES-ENGINE-016
 * @rule BR-AUTOMATION-RULES-ENGINE-030 (the description is part of the structure)
 */
function structureChanged(
  persisted: AutomationRulesEnginePersistedDefinition,
  desired: AutomationSaveRulesEngineDefinitionInput,
): boolean {
  if (persisted.name !== desired.name || !sameValue(persisted.description, desired.description)) {
    return true;
  }

  const persistedColumns = [...persisted.columns].sort((first, second) => first.sort - second.sort);

  if (
    !isDeepStrictEqual(
      persistedColumns.map((column) => column.id),
      desired.columns.map((column) => column.id),
    )
  ) {
    return true;
  }

  return desired.columns.some((column, index) => columnChanged(persistedColumns[index]!, column));
}

/**
 * A cell's `value`, `values` list or `parameters` that differ from what is stored is a rows change.
 * Leaving `values` out would let a save that only edits a list skip the rows permission.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-016
 * @rule BR-AUTOMATION-RULES-ENGINE-028 (a toggled stop flag is a rows change)
 */
function rowChanged(
  persisted: AutomationRulesEnginePersistedRow,
  desired: DesiredRow,
  survivingColumnIds: string[],
): boolean {
  if (
    persisted.isActive !== desired.isActive ||
    persisted.isStopsEvaluation !== desired.isStopsEvaluation
  ) {
    return true;
  }

  // Only the columns the save keeps: the cells of a deleted column go with it, under the structure
  // permission alone.
  return survivingColumnIds.some((columnId) => {
    const stored = persisted.cells.find((cell) => cell.columnId === columnId);
    const sent = desired.cells.find((cell) => cell.columnId === columnId);

    if (!stored || !sent) {
      return !!stored !== !!sent;
    }

    return (
      !sameValue(stored.value, sent.value) ||
      !sameValue(stored.values, sent.values) ||
      !sameValue(stored.parameters, sent.parameters)
    );
  });
}

function rowsChanged(
  persisted: AutomationRulesEnginePersistedDefinition,
  desired: AutomationSaveRulesEngineDefinitionInput,
): boolean {
  const persistedRows = [...persisted.rows].sort((first, second) => first.sort - second.sort);

  if (
    !isDeepStrictEqual(
      persistedRows.map((row) => row.id),
      desired.rows.map((row) => row.id),
    )
  ) {
    return true;
  }

  const survivingColumnIds = desired.columns.map((column) => column.id);

  return desired.rows.some((row, index) =>
    rowChanged(persistedRows[index]!, row, survivingColumnIds),
  );
}

/**
 * The parts of a definition a save changes, comparing the payload with what is stored (design D10).
 * A new definition is a structure change, and a rows change too when it already carries rows. A
 * cell counts as a rows change only in a column the save keeps, so deleting a column is structure
 * alone while filling a cell of a column added by the same save needs both permissions.
 */
export function automationRulesEngineDefinitionPermissionParts(
  persisted: AutomationRulesEnginePersistedDefinition | null,
  desired: AutomationSaveRulesEngineDefinitionInput,
): AutomationRulesEngineDefinitionPermissionParts {
  if (!persisted) {
    return { structure: true, rows: desired.rows.length > 0 };
  }

  return {
    structure: structureChanged(persisted, desired),
    rows: rowsChanged(persisted, desired),
  };
}

/** The permissions of the changed parts that the account does not hold, in a stable order. */
export function automationRulesEngineDefinitionMissingPermissions(
  parts: AutomationRulesEngineDefinitionPermissionParts,
  grantedPermissions: string[],
): string[] {
  const missing: string[] = [];

  if (
    parts.structure &&
    !grantedPermissions.includes(AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION)
  ) {
    missing.push(AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION);
  }

  if (parts.rows && !grantedPermissions.includes(AUTOMATION_RULES_ENGINE_ROWS_PERMISSION)) {
    missing.push(AUTOMATION_RULES_ENGINE_ROWS_PERMISSION);
  }

  return missing;
}
