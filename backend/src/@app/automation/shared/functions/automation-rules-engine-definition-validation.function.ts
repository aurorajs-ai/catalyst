import {
  AutomationRulesEngineDefinitionColumnKindEnum,
  type AutomationSaveRulesEngineDefinitionInput,
} from '@api/graphql.js';
import {
  AUTOMATION_RULES_ENGINE_VALUE_KIND,
  type AutomationRulesEngineParameterType,
  type AutomationRulesEngineValueKind,
  type AutomationRulesEngineValueType,
} from '@bridges/automation/rules-engine/index.js';
import { assertAutomationRulesEngineCondition } from './automation-rules-engine-condition-guard.function.js';
import { automationStateMachineBadRequest } from './automation-state-machine-bad-request.function.js';

/** Length of the stored definition name (`rules-engine-definition.name`). */
const NAME_MAX_LENGTH = 128;
/** Length of the stored cell value (`rules-engine-definition-cell.value`). */
const VALUE_MAX_LENGTH = 255;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type DesiredColumn = AutomationSaveRulesEngineDefinitionInput['columns'][number];
type DesiredCell = AutomationSaveRulesEngineDefinitionInput['rows'][number]['cells'][number];

/** What a resolver is asked about: a field of the entity, or one parameter of an action type. */
export type AutomationRulesEngineOptionsTarget =
  | { type: 'field'; fieldCode: string }
  | { type: 'parameter'; actionTypeCode: string; parameterCode: string };

/** The catalog rows the save reads, indexed by id, plus the one lookup that needs the registry. */
export interface AutomationRulesEngineValidationCatalog {
  entityId: string;
  fields: ReadonlyMap<
    string,
    { id: string; entityId: string; code: string; valueType: AutomationRulesEngineValueType }
  >;
  operators: ReadonlyMap<
    string,
    {
      id: string;
      code: string;
      valueKind: AutomationRulesEngineValueKind;
      valueTypes: readonly AutomationRulesEngineValueType[];
    }
  >;
  actionTypes: ReadonlyMap<
    string,
    {
      id: string;
      entityId: string;
      code: string;
      parameters:
        | {
            code: string;
            label: string;
            type: AutomationRulesEngineParameterType;
            required: boolean;
          }[]
        | null;
    }
  >;
  /** Kind of every column already stored for this definition (empty for a new one). */
  persistedColumnKinds: ReadonlyMap<string, AutomationRulesEngineDefinitionColumnKindEnum>;
  /** The subset of `codes` that the target's options resolver returns. */
  findOptionCodes(target: AutomationRulesEngineOptionsTarget, codes: string[]): Promise<string[]>;
}

interface PendingOptionCheck {
  target: AutomationRulesEngineOptionsTarget;
  code: string;
  rejection: () => Error;
}

const isPresent = (value: unknown): boolean => value !== undefined && value !== null;

/**
 * @rule BR-AUTOMATION-RULES-ENGINE-025
 * @rule BR-AUTOMATION-RULES-ENGINE-026
 */
function validateColumn(
  column: DesiredColumn,
  catalog: AutomationRulesEngineValidationCatalog,
): void {
  const unknownTarget = (target: 'field' | 'operator' | 'actionType') =>
    automationStateMachineBadRequest(
      'rulesEngineDefinitionColumnTargetUnknown',
      `Column ${column.id} refers to a ${target} that does not exist in the catalog of this entity`,
      { columnId: column.id, target },
    );
  const kindMismatch = () =>
    automationStateMachineBadRequest(
      'rulesEngineDefinitionColumnKindMismatch',
      `Column ${column.id} carries references that do not belong to a ${column.kind} column`,
      { columnId: column.id, kind: column.kind },
    );

  const persistedKind = catalog.persistedColumnKinds.get(column.id);

  // `kind` is createOnly: the update service would not reject it, it would silently keep the old one.
  if (persistedKind !== undefined && persistedKind !== column.kind) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionColumnKindChanged',
      `The kind of column ${column.id} is fixed at creation`,
      { columnId: column.id, kind: persistedKind },
    );
  }

  if (column.kind === AutomationRulesEngineDefinitionColumnKindEnum.ACTION) {
    const actionType = column.actionTypeId
      ? catalog.actionTypes.get(column.actionTypeId)
      : undefined;

    if (!actionType || actionType.entityId !== catalog.entityId) {
      throw unknownTarget('actionType');
    }

    if (
      isPresent(column.fieldId) ||
      isPresent(column.operatorId) ||
      isPresent(column.allowedValues)
    ) {
      throw kindMismatch();
    }

    return;
  }

  const field = column.fieldId ? catalog.fields.get(column.fieldId) : undefined;
  const operator = column.operatorId ? catalog.operators.get(column.operatorId) : undefined;

  if (!field || field.entityId !== catalog.entityId) {
    throw unknownTarget('field');
  }

  if (!operator) {
    throw unknownTarget('operator');
  }

  // The column alone is the configuration error, so it is rejected whether or not a cell is filled.
  if (!operator.valueTypes.includes(field.valueType)) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionOperatorTypeMismatch',
      `The operator ${operator.code} of column ${column.id} does not accept a ${field.valueType} field`,
      { columnId: column.id, operatorCode: operator.code, valueType: field.valueType },
    );
  }

  if (isPresent(column.actionTypeId)) {
    throw kindMismatch();
  }

  if (!isPresent(column.allowedValues)) {
    return;
  }

  const allowedValues = column.allowedValues!;
  const takesFreeValue = field.valueType === 'TEXT' || field.valueType === 'NUMBER';

  if (operator.valueKind === AUTOMATION_RULES_ENGINE_VALUE_KIND.NONE || !takesFreeValue) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionAllowedValuesForbidden',
      `Column ${column.id} cannot declare allowed values: its operator takes no value or its field takes no free value`,
      { columnId: column.id },
    );
  }

  const isValid =
    allowedValues.length > 0 &&
    allowedValues.every((value) => typeof value === 'string' && value.trim() !== '') &&
    new Set(allowedValues).size === allowedValues.length;

  if (!isValid) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionAllowedValuesInvalid',
      `The allowed values of column ${column.id} must be a non-empty list of distinct, non-blank texts`,
      { columnId: column.id },
    );
  }
}

function validateConditionCell(
  rowId: string,
  column: DesiredColumn,
  cell: DesiredCell,
  catalog: AutomationRulesEngineValidationCatalog,
  pending: PendingOptionCheck[],
): void {
  if (isPresent(cell.parameters)) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionCellKindMismatch',
      `The cell of row ${rowId} in condition column ${column.id} carries parameters`,
      { rowId, columnId: column.id },
    );
  }

  const field = catalog.fields.get(column.fieldId!)!;
  const operator = catalog.operators.get(column.operatorId!)!;

  // The generated rule does not exist yet: the row stands in for it, and only the messages of the
  // value checks are read, because the field belongs to the entity (validated with the column).
  assertAutomationRulesEngineCondition({
    ruleId: rowId,
    ruleEntityId: catalog.entityId,
    fieldId: field.id,
    fieldEntityId: field.entityId,
    operator,
    value: cell.value,
    values: cell.values,
  });

  // A `LIST` cell is judged element by element, with the same checks and keys as a single value.
  if (Array.isArray(cell.values) && cell.values.length) {
    for (const value of cell.values) {
      // An empty element is as absent as an empty single value, but only the guard may skip that one.
      if (value === '') {
        throw automationStateMachineBadRequest(
          'rulesEngineDefinitionValueBlank',
          `A value in the list of column ${column.id} is empty`,
          { columnId: column.id },
        );
      }

      validateConditionValue(value, column, field, pending);
    }

    return;
  }

  if (cell.value !== undefined && cell.value !== null && cell.value !== '') {
    validateConditionValue(cell.value, column, field, pending);
  }
}

/** @rule BR-AUTOMATION-RULES-ENGINE-025 */
function validateConditionValue(
  value: string,
  column: DesiredColumn,
  field: { code: string; valueType: AutomationRulesEngineValueType },
  pending: PendingOptionCheck[],
): void {
  if (value.length > VALUE_MAX_LENGTH) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionValueTooLong',
      `The value of column ${column.id} is longer than ${VALUE_MAX_LENGTH} characters`,
      { columnId: column.id, max: VALUE_MAX_LENGTH },
    );
  }

  if (field.valueType === 'NUMBER' && (value.trim() === '' || !Number.isFinite(Number(value)))) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionValueNotNumber',
      `The value "${value}" of column ${column.id} is not a number`,
      { columnId: column.id, value },
    );
  }

  // Exactly what `String(true)` produces: the evaluator compares the text form of the fact.
  if (field.valueType === 'BOOLEAN' && value !== 'true' && value !== 'false') {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionValueNotBoolean',
      `The value "${value}" of column ${column.id} is not true or false`,
      { columnId: column.id, value },
    );
  }

  if (
    isPresent(column.allowedValues) &&
    (field.valueType === 'TEXT' || field.valueType === 'NUMBER') &&
    !column.allowedValues!.includes(value)
  ) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionValueNotAllowed',
      `The value "${value}" is not one of the allowed values of column ${column.id}`,
      { columnId: column.id, value },
    );
  }

  if (field.valueType === 'OPTIONS' || field.valueType === 'REFERENCE') {
    pending.push({
      target: { type: 'field', fieldCode: field.code },
      code: value,
      rejection: () =>
        automationStateMachineBadRequest(
          'rulesEngineDefinitionValueUnknownOption',
          `The value "${value}" of column ${column.id} is not an option of field ${field.code}`,
          { columnId: column.id, value },
        ),
    });
  }
}

function validateActionCell(
  rowId: string,
  column: DesiredColumn,
  cell: DesiredCell,
  catalog: AutomationRulesEngineValidationCatalog,
  pending: PendingOptionCheck[],
): void {
  if (isPresent(cell.value) || isPresent(cell.values)) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionCellKindMismatch',
      `The cell of row ${rowId} in action column ${column.id} carries a value`,
      { rowId, columnId: column.id },
    );
  }

  const actionType = catalog.actionTypes.get(column.actionTypeId!)!;
  const declared = actionType.parameters ?? [];
  const parameters = cell.parameters ?? {};

  if (typeof parameters !== 'object' || Array.isArray(parameters)) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionParametersInvalid',
      `The parameters of row ${rowId} in column ${column.id} must be an object`,
      { rowId, columnId: column.id },
    );
  }

  const sent = parameters as Record<string, unknown>;

  for (const key of Object.keys(sent)) {
    if (!declared.some((parameter) => parameter.code === key)) {
      throw automationStateMachineBadRequest(
        'rulesEngineDefinitionParameterUnknown',
        `The action ${actionType.code} declares no parameter "${key}"`,
        { columnId: column.id, parameterCode: key },
      );
    }
  }

  for (const parameter of declared) {
    const value = sent[parameter.code];
    const isMissing = value === undefined || value === null || value === '';

    if (isMissing) {
      if (parameter.required) {
        throw automationStateMachineBadRequest(
          'rulesEngineDefinitionParameterRequired',
          `The parameter "${parameter.code}" of action ${actionType.code} is required`,
          { columnId: column.id, parameterCode: parameter.code },
        );
      }

      continue;
    }

    const invalid = () =>
      automationStateMachineBadRequest(
        'rulesEngineDefinitionParameterInvalid',
        `The parameter "${parameter.code}" of action ${actionType.code} does not match its type ${parameter.type}`,
        { columnId: column.id, parameterCode: parameter.code, type: parameter.type },
      );

    switch (parameter.type) {
      case 'TEXT':
      case 'MULTILINE_TEXT':
        if (typeof value !== 'string') {
          throw invalid();
        }
        break;
      case 'NUMBER':
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          throw invalid();
        }
        break;
      case 'EMAIL_LIST':
        if (
          !Array.isArray(value) ||
          value.length === 0 ||
          !value.every((email) => typeof email === 'string' && EMAIL_PATTERN.test(email)) ||
          new Set(value).size !== value.length
        ) {
          throw invalid();
        }
        break;
      case 'OPTIONS':
      case 'REFERENCE':
        if (typeof value !== 'string') {
          throw invalid();
        }

        pending.push({
          target: {
            type: 'parameter',
            actionTypeCode: actionType.code,
            parameterCode: parameter.code,
          },
          code: value,
          rejection: () =>
            automationStateMachineBadRequest(
              'rulesEngineDefinitionParameterUnknownOption',
              `The value "${value}" of parameter "${parameter.code}" is not an option`,
              { columnId: column.id, parameterCode: parameter.code, value },
            ),
        });
        break;
    }
  }
}

/**
 * Judges a save payload against the catalog before any write (specs/rules-engine-decision-tables:
 * "Columns and cells are validated before any write"). Everything that needs no lookup runs first;
 * the options resolvers, which reach the consumer's data, are asked only once the payload is
 * otherwise sound. The first rejection is thrown as a translated 400.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-025
 * @rule BR-AUTOMATION-RULES-ENGINE-026
 */
export async function automationRulesEngineValidateDefinition(
  desired: AutomationSaveRulesEngineDefinitionInput,
  catalog: AutomationRulesEngineValidationCatalog,
): Promise<void> {
  if (desired.name.trim() === '' || desired.name.length > NAME_MAX_LENGTH) {
    throw automationStateMachineBadRequest(
      'rulesEngineDefinitionNameInvalid',
      `The definition name must be a non-blank text of at most ${NAME_MAX_LENGTH} characters`,
      { max: NAME_MAX_LENGTH },
    );
  }

  const ids = new Set<string>();

  for (const { id } of [...desired.columns, ...desired.rows]) {
    if (ids.has(id)) {
      throw automationStateMachineBadRequest(
        'rulesEngineDefinitionIdDuplicated',
        `The id ${id} appears twice in the definition`,
        { id },
      );
    }

    ids.add(id);
  }

  for (const column of desired.columns) {
    validateColumn(column, catalog);
  }

  const columnsById = new Map(desired.columns.map((column) => [column.id, column]));
  const pending: PendingOptionCheck[] = [];

  for (const row of desired.rows) {
    const seenColumnIds = new Set<string>();

    for (const cell of row.cells) {
      const column = columnsById.get(cell.columnId);

      if (!column) {
        throw automationStateMachineBadRequest(
          'rulesEngineDefinitionCellColumnUnknown',
          `A cell of row ${row.id} refers to column ${cell.columnId}, which is not in this definition`,
          { rowId: row.id, columnId: cell.columnId },
        );
      }

      if (seenColumnIds.has(cell.columnId)) {
        throw automationStateMachineBadRequest(
          'rulesEngineDefinitionCellDuplicated',
          `Row ${row.id} has two cells in column ${cell.columnId}`,
          { rowId: row.id, columnId: cell.columnId },
        );
      }

      seenColumnIds.add(cell.columnId);

      if (column.kind === AutomationRulesEngineDefinitionColumnKindEnum.CONDITION) {
        validateConditionCell(row.id, column, cell, catalog, pending);
      } else {
        validateActionCell(row.id, column, cell, catalog, pending);
      }
    }
  }

  for (const check of pending) {
    const found = await catalog.findOptionCodes(check.target, [check.code]);

    if (!found.includes(check.code)) {
      throw check.rejection();
    }
  }
}
