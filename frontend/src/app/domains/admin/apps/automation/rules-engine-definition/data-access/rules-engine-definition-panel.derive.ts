import {
  AutomationRulesEngineDefinitionColumnKindEnum,
  AutomationRulesEngineFieldValueTypeEnum,
  AutomationRulesEngineOperatorValueKindEnum,
  type AutomationRulesEngineActionType,
  type AutomationRulesEngineDefinitionPanelFieldsFragment,
  type AutomationRulesEngineField,
  type AutomationRulesEngineOperator,
  type AutomationSaveRulesEngineDefinitionInput,
} from '@src/src/app/aurora.types';

// Pure derivations of the rules-engine panel: no Angular, so every rule is testable without a
// component. The client-side checks mirror
// backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts;
// the server stays the authority (it also resolves option codes, which the client cannot).

const COLUMN_KIND = AutomationRulesEngineDefinitionColumnKindEnum;
const VALUE_TYPE = AutomationRulesEngineFieldValueTypeEnum;
const VALUE_KIND = AutomationRulesEngineOperatorValueKindEnum;

/** Stored lengths: `rules-engine-definition.name` and `rules-engine-definition-cell.value`. */
const NAME_MAX_LENGTH = 128;
const VALUE_MAX_LENGTH = 255;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Shown for a present cell that carries no data of its own (an "exists" condition, a bare action). */
const PRESENT_MARK = '✓';

export type RulesEngineDefinitionSource = AutomationRulesEngineDefinitionPanelFieldsFragment;

export const PARAMETER_TYPE = {
  TEXT: 'TEXT',
  MULTILINE_TEXT: 'MULTILINE_TEXT',
  NUMBER: 'NUMBER',
  OPTIONS: 'OPTIONS',
  REFERENCE: 'REFERENCE',
  EMAIL_LIST: 'EMAIL_LIST',
} as const;

export type RulesEngineParameterType = (typeof PARAMETER_TYPE)[keyof typeof PARAMETER_TYPE];

/** One entry of the JSON `parameters` an action type declares (the registrar writes it). */
export interface RulesEngineActionParameter {
  code: string;
  label: string;
  type: RulesEngineParameterType;
  required: boolean;
}

/** The vocabulary of one entity as the catalog queries return it (operators are global). */
export interface RulesEngineCatalog {
  fields: Pick<AutomationRulesEngineField, 'id' | 'code' | 'label' | 'valueType'>[];
  operators: Pick<
    AutomationRulesEngineOperator,
    'id' | 'code' | 'label' | 'valueKind' | 'valueTypes'
  >[];
  actionTypes: Pick<AutomationRulesEngineActionType, 'id' | 'code' | 'label' | 'parameters'>[];
}

export interface DraftColumn {
  id: string;
  kind: AutomationRulesEngineDefinitionColumnKindEnum;
  fieldId: string | null;
  operatorId: string | null;
  actionTypeId: string | null;
  allowedValues: string[] | null;
}

/** `value` fills a `SINGLE` condition cell, `values` a `LIST` one, `parameters` an action cell. */
export interface DraftCell {
  value: string | null;
  values: string[] | null;
  parameters: Record<string, unknown> | null;
}

export interface DraftRow {
  id: string;
  isActive: boolean;
  /** A matching row with the flag on ends the evaluation: no row of later priority runs. */
  isStopsEvaluation: boolean;
  /** By column id. A column with no key is an absent cell: "any value", or "no action". */
  cells: Record<string, DraftCell>;
}

export interface DefinitionDraft {
  id: string;
  entityId: string;
  name: string;
  /** The textarea value: an empty text stands for "no description". */
  description: string;
  columns: DraftColumn[];
  rows: DraftRow[];
}

export interface DirtyParts {
  structure: boolean;
  rows: boolean;
}

type SaveColumn = AutomationSaveRulesEngineDefinitionInput['columns'][number];
type SaveRow = AutomationSaveRulesEngineDefinitionInput['rows'][number];

function compact<T>(items: readonly (T | null | undefined)[] | null | undefined): T[] {
  return (items ?? []).filter((item): item is T => item !== null && item !== undefined);
}

/** Deep copy for the plain JSON a cell holds, so editing the draft never edits the stored object. */
function cloneParameters(parameters: unknown): Record<string, unknown> | null {
  return parameters === null || parameters === undefined
    ? null
    : (JSON.parse(JSON.stringify(parameters)) as Record<string, unknown>);
}

/**
 * Conditions first, then actions, each kind keeping its own order. The engine requires every
 * condition to hold, so their order means nothing, while the actions run in column order: a
 * single mixed list would suggest a meaning the engine does not have.
 */
export function groupColumns<T extends { kind: AutomationRulesEngineDefinitionColumnKindEnum }>(
  columns: readonly T[],
): T[] {
  return [
    ...columns.filter((column) => column.kind !== COLUMN_KIND.ACTION),
    ...columns.filter((column) => column.kind === COLUMN_KIND.ACTION),
  ];
}

export function draftFromDefinition(definition: RulesEngineDefinitionSource): DefinitionDraft {
  const columns = compact(definition.columns).sort((first, second) => first.sort - second.sort);
  const rows = compact(definition.rows).sort((first, second) => first.sort - second.sort);

  return {
    id: definition.id,
    entityId: definition.entityId,
    name: definition.name,
    description: definition.description ?? '',
    columns: groupColumns(
      columns.map((column) => ({
        id: column.id,
        kind: column.kind,
        fieldId: column.fieldId ?? null,
        operatorId: column.operatorId ?? null,
        actionTypeId: column.actionTypeId ?? null,
        allowedValues: column.allowedValues ? [...column.allowedValues] : null,
      })),
    ),
    rows: rows.map((row) => ({
      id: row.id,
      isActive: row.isActive,
      isStopsEvaluation: row.isStopsEvaluation,
      cells: Object.fromEntries(
        compact(row.cells).map((cell) => [
          cell.columnId,
          {
            value: cell.value ?? null,
            values: cell.values ? [...cell.values] : null,
            parameters: cloneParameters(cell.parameters),
          },
        ]),
      ),
    })),
  };
}

/** `id` is the client-generated UUID: the first save creates the definition under it. */
export function emptyDraft(entityId: string, id: string): DefinitionDraft {
  return { id, entityId, name: '', description: '', columns: [], rows: [] };
}

function toSaveColumn(column: DraftColumn): SaveColumn {
  if (column.kind === COLUMN_KIND.ACTION) {
    return { id: column.id, kind: column.kind, actionTypeId: column.actionTypeId };
  }

  return {
    id: column.id,
    kind: column.kind,
    fieldId: column.fieldId,
    operatorId: column.operatorId,
    ...(column.allowedValues ? { allowedValues: column.allowedValues } : {}),
  };
}

/** Array order is the stored `sort` of columns and rows; an id left out is deleted by the server. */
export function draftToSavePayload(
  draft: DefinitionDraft,
): AutomationSaveRulesEngineDefinitionInput {
  const columns = groupColumns(draft.columns);

  return {
    id: draft.id,
    entityId: draft.entityId,
    name: draft.name,
    // A blank text is no description; inner line breaks are kept as typed.
    description: draft.description.trim() === '' ? null : draft.description,
    columns: columns.map(toSaveColumn),
    rows: draft.rows.map((row): SaveRow => ({
      id: row.id,
      isActive: row.isActive,
      isStopsEvaluation: row.isStopsEvaluation,
      // Column order, and only columns that still exist: the server rejects a cell of a stranger.
      cells: columns.flatMap((column): SaveRow['cells'] => {
        const cell = row.cells[column.id];

        if (!cell) {
          return [];
        }

        return column.kind === COLUMN_KIND.ACTION
          ? [{ columnId: column.id, parameters: cell.parameters }]
          : [{ columnId: column.id, value: cell.value, values: cell.values }];
      }),
    })),
  };
}

function isDeepEqual(first: unknown, second: unknown): boolean {
  if (first === second) {
    return true;
  }

  if (Array.isArray(first) || Array.isArray(second)) {
    return (
      Array.isArray(first) &&
      Array.isArray(second) &&
      first.length === second.length &&
      first.every((item, index) => isDeepEqual(item, second[index]))
    );
  }

  if (typeof first === 'object' && typeof second === 'object' && first && second) {
    const firstEntries = Object.entries(first);

    return (
      firstEntries.length === Object.keys(second).length &&
      firstEntries.every(([key, item]) =>
        isDeepEqual(item, (second as Record<string, unknown>)[key]),
      )
    );
  }

  return false;
}

/** `undefined` and `null` both mean "nothing stored". */
function isSameValue(first: unknown, second: unknown): boolean {
  return isDeepEqual(first ?? null, second ?? null);
}

/**
 * A row whose active flag, stop flag or surviving cells differ from what is stored is a rows change.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-028 (a toggled stop flag is a rows change)
 */
function isRowChanged(
  stored: SaveRow,
  sent: SaveRow,
  survivingColumnIds: readonly string[],
): boolean {
  if (stored.isActive !== sent.isActive || stored.isStopsEvaluation !== sent.isStopsEvaluation) {
    return true;
  }

  // Only columns the save keeps: the cells of a deleted column go with it, under structure alone.
  return survivingColumnIds.some((columnId) => {
    const storedCell = stored.cells.find((cell) => cell.columnId === columnId);
    const sentCell = sent.cells.find((cell) => cell.columnId === columnId);

    if (!storedCell || !sentCell) {
      return !!storedCell !== !!sentCell;
    }

    return (
      !isSameValue(storedCell.value, sentCell.value) ||
      !isSameValue(storedCell.values, sentCell.values) ||
      !isSameValue(storedCell.parameters, sentCell.parameters)
    );
  });
}

/**
 * Which permission a save needs, judged the way the server judges it (the permission-parts
 * function of the automation BC): structure is the name, the description and the columns, rows are the rows, their
 * flag and order and their cells in columns that survive. `null` original = a new definition.
 */
export function definitionDirtyParts(
  original: DefinitionDraft | null,
  current: DefinitionDraft,
): DirtyParts {
  const sent = draftToSavePayload(current);

  if (!original) {
    return { structure: true, rows: sent.rows.length > 0 };
  }

  const stored = draftToSavePayload(original);
  const survivingColumnIds = sent.columns.map((column) => column.id);

  return {
    structure:
      stored.name !== sent.name ||
      stored.description !== sent.description ||
      !isDeepEqual(stored.columns, sent.columns),
    rows:
      !isDeepEqual(
        stored.rows.map((row) => row.id),
        sent.rows.map((row) => row.id),
      ) ||
      sent.rows.some((row, index) => isRowChanged(stored.rows[index], row, survivingColumnIds)),
  };
}

export const CELL_CONTROL = {
  TOGGLE: 'TOGGLE',
  LIST: 'LIST',
  ALLOWED_VALUES: 'ALLOWED_VALUES',
  OPTIONS: 'OPTIONS',
  REFERENCE: 'REFERENCE',
  NUMBER: 'NUMBER',
  TEXT: 'TEXT',
  MULTILINE_TEXT: 'MULTILINE_TEXT',
  BOOLEAN: 'BOOLEAN',
  EMAIL_LIST: 'EMAIL_LIST',
} as const;

export type CellControl = (typeof CELL_CONTROL)[keyof typeof CELL_CONTROL];

function takesFreeValue(valueType: AutomationRulesEngineFieldValueTypeEnum): boolean {
  return valueType === VALUE_TYPE.TEXT || valueType === VALUE_TYPE.NUMBER;
}

/** The control of a condition cell: what its operator, its field and its column allow. */
export function conditionControlKind(column: {
  valueType: AutomationRulesEngineFieldValueTypeEnum;
  valueKind: AutomationRulesEngineOperatorValueKindEnum;
  allowedValues: readonly string[] | null;
}): CellControl {
  if (column.valueKind === VALUE_KIND.NONE) {
    return CELL_CONTROL.TOGGLE;
  }

  if (column.valueKind === VALUE_KIND.LIST) {
    return CELL_CONTROL.LIST;
  }

  if (column.valueType === VALUE_TYPE.BOOLEAN) {
    return CELL_CONTROL.BOOLEAN;
  }

  if (column.allowedValues && column.allowedValues.length > 0 && takesFreeValue(column.valueType)) {
    return CELL_CONTROL.ALLOWED_VALUES;
  }

  switch (column.valueType) {
    case VALUE_TYPE.OPTIONS:
      return CELL_CONTROL.OPTIONS;
    case VALUE_TYPE.REFERENCE:
      return CELL_CONTROL.REFERENCE;
    case VALUE_TYPE.NUMBER:
      return CELL_CONTROL.NUMBER;
    default:
      return CELL_CONTROL.TEXT;
  }
}

/**
 * The operators a condition column may pick: those that declare the field's value type. Every
 * operator while no field is chosen (or the id matches none), so the column can still be built in
 * any order. The operator the column already holds stays in the list even when the field refuses
 * it, so the select shows what the column keeps while the type mismatch is flagged.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-026
 */
export function operatorsForField(
  catalog: Pick<RulesEngineCatalog, 'fields' | 'operators'>,
  fieldId: string | null,
  heldOperatorId: string | null = null,
): RulesEngineCatalog['operators'] {
  const field = catalog.fields.find((candidate) => candidate.id === fieldId);

  return field
    ? catalog.operators.filter(
        (operator) =>
          operator.id === heldOperatorId || operator.valueTypes.includes(field.valueType),
      )
    : catalog.operators;
}

/** The control of one parameter of an action cell. */
export function parameterControlKind(type: RulesEngineParameterType): CellControl {
  return CELL_CONTROL[type];
}

/** The header text of a column; empty while the column has not picked everything it needs. */
export function columnLabel(column: DraftColumn, catalog: RulesEngineCatalog): string {
  if (column.kind === COLUMN_KIND.ACTION) {
    return (
      catalog.actionTypes.find((candidate) => candidate.id === column.actionTypeId)?.label ?? ''
    );
  }

  const field = catalog.fields.find((candidate) => candidate.id === column.fieldId);
  const operator = catalog.operators.find((candidate) => candidate.id === column.operatorId);

  return field && operator ? `${field.label} ${operator.label}` : '';
}

/** A type that declares none has `null` parameters: its cell carries no data. */
export function actionParameters(
  actionType: Pick<AutomationRulesEngineActionType, 'parameters'>,
): RulesEngineActionParameter[] {
  return (actionType.parameters as RulesEngineActionParameter[] | null) ?? [];
}

export const DRAFT_ISSUE = {
  NAME_INVALID: 'NAME_INVALID',
  COLUMN_INCOMPLETE: 'COLUMN_INCOMPLETE',
  ALLOWED_VALUES_FORBIDDEN: 'ALLOWED_VALUES_FORBIDDEN',
  ALLOWED_VALUES_INVALID: 'ALLOWED_VALUES_INVALID',
  OPERATOR_TYPE_MISMATCH: 'OPERATOR_TYPE_MISMATCH',
  VALUE_REQUIRED: 'VALUE_REQUIRED',
  VALUES_REQUIRED: 'VALUES_REQUIRED',
  VALUE_FORBIDDEN: 'VALUE_FORBIDDEN',
  VALUE_BLANK: 'VALUE_BLANK',
  VALUE_TOO_LONG: 'VALUE_TOO_LONG',
  VALUE_NOT_NUMBER: 'VALUE_NOT_NUMBER',
  VALUE_NOT_BOOLEAN: 'VALUE_NOT_BOOLEAN',
  VALUE_NOT_ALLOWED: 'VALUE_NOT_ALLOWED',
  PARAMETER_REQUIRED: 'PARAMETER_REQUIRED',
  PARAMETER_INVALID: 'PARAMETER_INVALID',
} as const;

export type DraftIssueCode = (typeof DRAFT_ISSUE)[keyof typeof DRAFT_ISSUE];

/** Where the problem is, so the editor can mark the control and a translation can name it. */
export interface DraftIssue {
  code: DraftIssueCode;
  columnId?: string;
  rowId?: string;
  parameterCode?: string;
}

function hasText(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && value !== '';
}

/** The address shape the server accepts; the `EMAIL_LIST` cell passes it to `au-string-list` as its validator. */
export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

function isParameterMissing(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

function isParameterValid(type: RulesEngineParameterType, value: unknown): boolean {
  switch (type) {
    case PARAMETER_TYPE.NUMBER:
      return typeof value === 'number' && Number.isFinite(value);
    case PARAMETER_TYPE.EMAIL_LIST:
      return (
        Array.isArray(value) &&
        value.length > 0 &&
        value.every((email) => typeof email === 'string' && isValidEmail(email)) &&
        new Set(value).size === value.length
      );
    default:
      return typeof value === 'string';
  }
}

/** Allowed values narrow a free-value field compared to a value or to each element of a list; other fields already pick from a list. */
export function canRestrictValues(
  valueType: AutomationRulesEngineFieldValueTypeEnum,
  valueKind: AutomationRulesEngineOperatorValueKindEnum,
): boolean {
  return valueKind !== VALUE_KIND.NONE && takesFreeValue(valueType);
}

function allowedValuesIssue(
  column: DraftColumn,
  field: RulesEngineCatalog['fields'][number],
  operator: RulesEngineCatalog['operators'][number],
): DraftIssueCode | null {
  const allowedValues = column.allowedValues;

  if (!allowedValues) {
    return null;
  }

  if (!canRestrictValues(field.valueType, operator.valueKind)) {
    return DRAFT_ISSUE.ALLOWED_VALUES_FORBIDDEN;
  }

  const isValid =
    allowedValues.length > 0 &&
    allowedValues.every((value) => value.trim() !== '') &&
    new Set(allowedValues).size === allowedValues.length;

  return isValid ? null : DRAFT_ISSUE.ALLOWED_VALUES_INVALID;
}

/**
 * The checks one value passes, alone or as an element of a list. The `LIST` cell passes the same
 * function to `au-string-list` as its element validator.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-029
 */
export function conditionValueIssue(
  value: string,
  valueType: AutomationRulesEngineFieldValueTypeEnum,
  allowedValues: readonly string[] | null,
): DraftIssueCode | null {
  if (value.length > VALUE_MAX_LENGTH) {
    return DRAFT_ISSUE.VALUE_TOO_LONG;
  }

  if (valueType === VALUE_TYPE.NUMBER && (value.trim() === '' || !Number.isFinite(Number(value)))) {
    return DRAFT_ISSUE.VALUE_NOT_NUMBER;
  }

  // Exactly the two texts the server accepts: the evaluator compares the text form of the fact.
  if (valueType === VALUE_TYPE.BOOLEAN && value !== 'true' && value !== 'false') {
    return DRAFT_ISSUE.VALUE_NOT_BOOLEAN;
  }

  if (allowedValues && takesFreeValue(valueType) && !allowedValues.includes(value)) {
    return DRAFT_ISSUE.VALUE_NOT_ALLOWED;
  }

  return null;
}

function conditionCellIssue(
  column: DraftColumn,
  field: RulesEngineCatalog['fields'][number],
  operator: RulesEngineCatalog['operators'][number],
  cell: DraftCell,
): DraftIssueCode | null {
  const { value, values } = cell;
  const hasValue = hasText(value);
  const hasValues = !!values && values.length > 0;
  const { valueKind } = operator;

  if (valueKind === VALUE_KIND.SINGLE && !hasValue) {
    return DRAFT_ISSUE.VALUE_REQUIRED;
  }

  if (valueKind === VALUE_KIND.LIST && !hasValues) {
    return DRAFT_ISSUE.VALUES_REQUIRED;
  }

  if (
    (valueKind !== VALUE_KIND.SINGLE && hasValue) ||
    (valueKind !== VALUE_KIND.LIST && hasValues)
  ) {
    return DRAFT_ISSUE.VALUE_FORBIDDEN;
  }

  // The first element that fails speaks for the cell, like the server's first rejection.
  for (const candidate of valueKind === VALUE_KIND.LIST ? (values ?? []) : [value]) {
    if (valueKind === VALUE_KIND.LIST && !hasText(candidate)) {
      return DRAFT_ISSUE.VALUE_BLANK;
    }

    if (hasText(candidate)) {
      const code = conditionValueIssue(candidate, field.valueType, column.allowedValues);

      if (code) {
        return code;
      }
    }
  }

  return null;
}

function actionCellIssues(
  parameters: readonly RulesEngineActionParameter[],
  cell: DraftCell,
): { code: DraftIssueCode; parameterCode: string }[] {
  const sent = cell.parameters ?? {};

  return parameters.flatMap((parameter): { code: DraftIssueCode; parameterCode: string }[] => {
    const value = sent[parameter.code];

    if (isParameterMissing(value)) {
      return parameter.required
        ? [{ code: DRAFT_ISSUE.PARAMETER_REQUIRED, parameterCode: parameter.code }]
        : [];
    }

    return isParameterValid(parameter.type, value)
      ? []
      : [{ code: DRAFT_ISSUE.PARAMETER_INVALID, parameterCode: parameter.code }];
  });
}

/**
 * Every problem of the draft the client can see before sending it, in reading order: name, then
 * columns, then the cells row by row. Whether an option code exists is the server's to say.
 */
export function validateDraft(draft: DefinitionDraft, catalog: RulesEngineCatalog): DraftIssue[] {
  const issues: DraftIssue[] = [];

  if (draft.name.trim() === '' || draft.name.length > NAME_MAX_LENGTH) {
    issues.push({ code: DRAFT_ISSUE.NAME_INVALID });
  }

  const resolved = new Map<
    string,
    | {
        kind: 'CONDITION';
        column: DraftColumn;
        field: RulesEngineCatalog['fields'][number];
        operator: RulesEngineCatalog['operators'][number];
      }
    | { kind: 'ACTION'; parameters: RulesEngineActionParameter[] }
  >();

  for (const column of draft.columns) {
    if (column.kind === COLUMN_KIND.ACTION) {
      const actionType = catalog.actionTypes.find(
        (candidate) => candidate.id === column.actionTypeId,
      );

      if (!actionType) {
        issues.push({ code: DRAFT_ISSUE.COLUMN_INCOMPLETE, columnId: column.id });
        continue;
      }

      resolved.set(column.id, { kind: 'ACTION', parameters: actionParameters(actionType) });
      continue;
    }

    const field = catalog.fields.find((candidate) => candidate.id === column.fieldId);
    const operator = catalog.operators.find((candidate) => candidate.id === column.operatorId);

    if (!field || !operator) {
      issues.push({ code: DRAFT_ISSUE.COLUMN_INCOMPLETE, columnId: column.id });
      continue;
    }

    // @rule BR-AUTOMATION-RULES-ENGINE-026
    // Before the allowed values and the cells, like the server: the column alone is the error.
    if (!operator.valueTypes.includes(field.valueType)) {
      issues.push({ code: DRAFT_ISSUE.OPERATOR_TYPE_MISMATCH, columnId: column.id });
      continue;
    }

    const code = allowedValuesIssue(column, field, operator);

    if (code) {
      issues.push({ code, columnId: column.id });
    }

    resolved.set(column.id, { kind: 'CONDITION', column, field, operator });
  }

  for (const row of draft.rows) {
    for (const column of draft.columns) {
      const cell = row.cells[column.id];
      const target = resolved.get(column.id);

      if (!cell || !target) {
        continue;
      }

      if (target.kind === 'ACTION') {
        for (const issue of actionCellIssues(target.parameters, cell)) {
          issues.push({ ...issue, columnId: column.id, rowId: row.id });
        }

        continue;
      }

      const code = conditionCellIssue(target.column, target.field, target.operator, cell);

      if (code) {
        issues.push({ code, columnId: column.id, rowId: row.id });
      }
    }
  }

  return issues;
}

/** Moves one item to a new index in a copy, so the caller can restore the original on failure. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const moved = [...items];
  const [item] = moved.splice(from, 1);

  moved.splice(to, 0, item);

  return moved;
}

/** What resolves a stored option code: a condition's field, or one parameter of an action type. */
export type OptionsTarget =
  { fieldCode: string } | { actionTypeCode: string; parameterCode: string };

/** Two targets are the same lookup exactly when their keys are equal. */
export function optionsTargetKey(target: OptionsTarget): string {
  return 'fieldCode' in target
    ? `field:${target.fieldCode}`
    : `action:${target.actionTypeCode}:${target.parameterCode}`;
}

/**
 * Resolves a stored option code to the label the options query returned for it. The target is
 * part of the question: two fields of one entity may store the same code with different labels.
 */
export type OptionLabelLookup = (code: string, target: OptionsTarget) => string | undefined;

function formatParameterValue(
  actionTypeCode: string,
  parameter: RulesEngineActionParameter,
  value: unknown,
  labelOf: OptionLabelLookup,
): string {
  if (Array.isArray(value)) {
    return value.join(', ');
  }

  const text = String(value);

  return parameter.type === PARAMETER_TYPE.OPTIONS || parameter.type === PARAMETER_TYPE.REFERENCE
    ? (labelOf(text, { actionTypeCode, parameterCode: parameter.code }) ?? text)
    : text;
}

/** The text a compact table shows for one cell; an absent cell shows nothing (the table names it). */
export function cellDisplayText(
  cell: DraftCell | undefined,
  column: DraftColumn,
  catalog: RulesEngineCatalog,
  labelOf: OptionLabelLookup,
): string {
  if (!cell) {
    return '';
  }

  if (column.kind === COLUMN_KIND.ACTION) {
    const actionType = catalog.actionTypes.find(
      (candidate) => candidate.id === column.actionTypeId,
    );
    const sent = cell.parameters ?? {};
    const parts = actionParameters(actionType ?? { parameters: null })
      .filter((parameter) => !isParameterMissing(sent[parameter.code]))
      .map(
        (parameter) =>
          `${parameter.label}: ${formatParameterValue(actionType?.code ?? '', parameter, sent[parameter.code], labelOf)}`,
      );

    return parts.length > 0 ? parts.join('; ') : PRESENT_MARK;
  }

  const field = catalog.fields.find((candidate) => candidate.id === column.fieldId);
  const operator = catalog.operators.find((candidate) => candidate.id === column.operatorId);

  if (operator?.valueKind === VALUE_KIND.NONE) {
    return PRESENT_MARK;
  }

  // A BOOLEAN is stored as 'true'/'false' and shown through the same lookup as an option code.
  const isOption =
    field?.valueType === VALUE_TYPE.OPTIONS ||
    field?.valueType === VALUE_TYPE.REFERENCE ||
    field?.valueType === VALUE_TYPE.BOOLEAN;
  const show = (value: string): string =>
    isOption && value !== '' && field
      ? (labelOf(value, { fieldCode: field.code }) ?? value)
      : value;

  return operator?.valueKind === VALUE_KIND.LIST
    ? (cell.values ?? []).map(show).join(', ')
    : show(cell.value ?? '');
}
