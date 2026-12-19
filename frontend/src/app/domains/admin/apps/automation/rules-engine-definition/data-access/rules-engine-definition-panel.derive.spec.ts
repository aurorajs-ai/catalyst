import {
  AutomationRulesEngineDefinitionColumnKindEnum as ColumnKind,
  AutomationRulesEngineOperatorValueKindEnum as ValueKind,
  AutomationRulesEngineFieldValueTypeEnum as ValueType,
} from '@src/src/app/aurora.types';
import {
  actionParameters,
  canRestrictValues,
  CELL_CONTROL,
  cellDisplayText,
  columnLabel,
  conditionControlKind,
  definitionDirtyParts,
  DRAFT_ISSUE,
  draftFromDefinition,
  draftToSavePayload,
  emptyDraft,
  isValidEmail,
  moveItem,
  operatorsForField,
  parameterControlKind,
  validateDraft,
  type DefinitionDraft,
  type DraftIssue,
  type RulesEngineCatalog,
  type RulesEngineDefinitionSource,
} from './rules-engine-definition-panel.derive';

const NON_BOOLEAN_TYPES = ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'];
const ALL_TYPES = [...NON_BOOLEAN_TYPES, 'BOOLEAN'];

const catalog: RulesEngineCatalog = {
  fields: [
    { id: 'f-code', code: 'CODE', label: 'Code', valueType: ValueType.TEXT },
    { id: 'f-amount', code: 'AMOUNT', label: 'Amount', valueType: ValueType.NUMBER },
    { id: 'f-state', code: 'STATE', label: 'State', valueType: ValueType.OPTIONS },
    { id: 'f-partner', code: 'PARTNER', label: 'Partner', valueType: ValueType.REFERENCE },
    { id: 'f-urgent', code: 'IS_URGENT', label: 'Is urgent', valueType: ValueType.BOOLEAN },
  ],
  operators: [
    {
      id: 'o-eq',
      code: 'EQUALS',
      label: 'equals',
      valueKind: ValueKind.SINGLE,
      valueTypes: [...ALL_TYPES],
    },
    {
      id: 'o-ne',
      code: 'NOT_EQUALS',
      label: 'differs',
      valueKind: ValueKind.SINGLE,
      valueTypes: [...ALL_TYPES],
    },
    {
      id: 'o-exists',
      code: 'EXISTS',
      label: 'exists',
      valueKind: ValueKind.NONE,
      valueTypes: [...NON_BOOLEAN_TYPES],
    },
    {
      id: 'o-in',
      code: 'IN',
      label: 'is one of',
      valueKind: ValueKind.LIST,
      valueTypes: [...NON_BOOLEAN_TYPES],
    },
  ],
  actionTypes: [
    {
      id: 'a-forward',
      code: 'FORWARD',
      label: 'Forward',
      parameters: [{ code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: true }],
    },
    {
      id: 'a-hold',
      code: 'HOLD',
      label: 'Hold',
      parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
    },
    {
      id: 'a-associate',
      code: 'ASSOCIATE_PARTNER',
      label: 'Associate partner',
      parameters: [{ code: 'partnerCode', label: 'Partner', type: 'REFERENCE', required: true }],
    },
    {
      id: 'a-move',
      code: 'MOVE_TO_STATE',
      label: 'Move to state',
      parameters: [{ code: 'stateCode', label: 'State', type: 'OPTIONS', required: true }],
    },
    {
      id: 'a-note',
      code: 'NOTE',
      label: 'Note',
      parameters: [
        { code: 'text', label: 'Text', type: 'TEXT', required: false },
        { code: 'days', label: 'Days', type: 'NUMBER', required: false },
      ],
    },
    { id: 'a-fail', code: 'FAIL', label: 'Fail', parameters: null },
  ],
};

// Columns and rows arrive unordered from the server: `sort` is the only order that counts.
const source: RulesEngineDefinitionSource = {
  id: 'd-1',
  entityId: 'e-1',
  name: 'Routing',
  description: 'Routes by code',
  sort: 10,
  columns: [
    {
      id: 'c-hold',
      kind: ColumnKind.ACTION,
      sort: 3,
      fieldId: null,
      operatorId: null,
      actionTypeId: 'a-hold',
      allowedValues: null,
    },
    {
      id: 'c-code',
      kind: ColumnKind.CONDITION,
      sort: 1,
      fieldId: 'f-code',
      operatorId: 'o-eq',
      actionTypeId: null,
      allowedValues: ['A-1', 'B-2'],
    },
    {
      id: 'c-state',
      kind: ColumnKind.CONDITION,
      sort: 2,
      fieldId: 'f-state',
      operatorId: 'o-eq',
      actionTypeId: null,
      allowedValues: null,
    },
  ],
  rows: [
    {
      id: 'r-2',
      sort: 2,
      isActive: false,
      isStopsEvaluation: true,
      cells: [{ id: 'x-3', columnId: 'c-code', value: 'B-2', values: null, parameters: null }],
    },
    {
      id: 'r-1',
      sort: 1,
      isActive: true,
      isStopsEvaluation: false,
      cells: [
        { id: 'x-1', columnId: 'c-code', value: 'A-1', values: null, parameters: null },
        { id: 'x-2', columnId: 'c-hold', value: null, values: null, parameters: { days: 7 } },
      ],
    },
  ],
};

function persistedDraft(): DefinitionDraft {
  return draftFromDefinition(source);
}

function issuesOf(draft: DefinitionDraft): DraftIssue[] {
  return validateDraft(draft, catalog);
}

function codesOf(draft: DefinitionDraft): string[] {
  return issuesOf(draft).map((issue) => issue.code);
}

// A definition whose only condition is `CODE IN`, the cell of its single row holding the values.
function listSource(values: string[] | null): RulesEngineDefinitionSource {
  return {
    id: 'd-list',
    entityId: 'e-1',
    name: 'Lists',
    description: null,
    sort: 1,
    columns: [
      {
        id: 'c-list',
        kind: ColumnKind.CONDITION,
        sort: 1,
        fieldId: 'f-code',
        operatorId: 'o-in',
        actionTypeId: null,
        allowedValues: null,
      },
    ],
    rows: [
      {
        id: 'r-1',
        sort: 1,
        isActive: true,
        isStopsEvaluation: false,
        cells: [{ id: 'x-1', columnId: 'c-list', value: null, values, parameters: null }],
      },
    ],
  };
}

function listDraft(values: string[] | null): DefinitionDraft {
  return draftFromDefinition(listSource(values));
}

describe('draftFromDefinition', () => {
  it('should copy the values of a list cell without sharing the stored array', () => {
    const stored = listSource(['A-1', 'B-2']);
    const draft = draftFromDefinition(stored);

    expect(draft.rows[0].cells['c-list']).toEqual({
      value: null,
      values: ['A-1', 'B-2'],
      parameters: null,
    });

    draft.rows[0].cells['c-list'].values!.push('C-3');

    expect(stored.rows![0]!.cells![0]!.values).toEqual(['A-1', 'B-2']);
  });

  it('should order columns and rows by sort, not by arrival order', () => {
    const draft = persistedDraft();

    expect(draft.columns.map((column) => column.id)).toEqual(['c-code', 'c-state', 'c-hold']);
    expect(draft.rows.map((row) => row.id)).toEqual(['r-1', 'r-2']);
  });

  it('should open an interleaved stored definition with conditions first, keeping each kind order', () => {
    const interleaved: RulesEngineDefinitionSource = {
      ...source,
      columns: [
        { ...source.columns![1]!, id: 'c-code', sort: 1 },
        { ...source.columns![0]!, id: 'c-hold', sort: 2 },
        { ...source.columns![2]!, id: 'c-state', sort: 3 },
        { ...source.columns![0]!, id: 'c-hold-2', sort: 4 },
      ],
    };

    expect(draftFromDefinition(interleaved).columns.map((column) => column.id)).toEqual([
      'c-code',
      'c-state',
      'c-hold',
      'c-hold-2',
    ]);
  });

  it('should key the cells of a row by column and leave absent cells out', () => {
    const [first, second] = persistedDraft().rows;

    expect(first.cells).toEqual({
      'c-code': { value: 'A-1', values: null, parameters: null },
      'c-hold': { value: null, values: null, parameters: { days: 7 } },
    });
    expect(Object.keys(second.cells)).toEqual(['c-code']);
    expect('c-state' in second.cells).toBe(false);
  });

  it('should keep the name, the entity, the active flag and the allowed values', () => {
    const draft = persistedDraft();

    expect(draft).toMatchObject({ id: 'd-1', entityId: 'e-1', name: 'Routing' });
    expect(draft.rows.map((row) => row.isActive)).toEqual([true, false]);
    expect(draft.columns[0].allowedValues).toEqual(['A-1', 'B-2']);
    expect(draft.columns[1].allowedValues).toBeNull();
  });

  it('should keep the description, and read a missing one as an empty text', () => {
    expect(persistedDraft().description).toBe('Routes by code');
    expect(draftFromDefinition({ ...source, description: null }).description).toBe('');
  });

  it('should copy the stops-evaluation flag of every row', () => {
    const draft = persistedDraft();

    expect(draft.rows.map((row) => row.isStopsEvaluation)).toEqual([false, true]);
  });

  it('should not share the stored parameters object with the draft', () => {
    const draft = persistedDraft();
    const parameters = draft.rows[0].cells['c-hold'].parameters as Record<string, unknown>;

    parameters['days'] = 99;

    expect(source.rows![1]!.cells![1]!.parameters).toEqual({ days: 7 });
  });
});

describe('emptyDraft', () => {
  it('should start with no columns and no rows, bound to the entity and the client id', () => {
    expect(emptyDraft('e-9', 'd-new')).toEqual({
      id: 'd-new',
      entityId: 'e-9',
      name: '',
      description: '',
      columns: [],
      rows: [],
    });
  });
});

describe('draftToSavePayload', () => {
  it('should send columns and rows in draft order, the array order being the stored sort', () => {
    const draft = persistedDraft();
    draft.columns.reverse();
    draft.rows.reverse();

    const payload = draftToSavePayload(draft);

    // Conditions first, each kind keeping its own order: the actions run in column order.
    expect(payload.columns.map((column) => column.id)).toEqual(['c-state', 'c-code', 'c-hold']);
    expect(payload.rows.map((row) => row.id)).toEqual(['r-2', 'r-1']);
  });

  it('should emit conditions before actions even when the draft interleaves them', () => {
    const draft = persistedDraft();
    const [code, state, hold] = draft.columns;

    draft.columns = [code, hold, state];

    expect(draftToSavePayload(draft).columns.map((column) => column.id)).toEqual([
      'c-code',
      'c-state',
      'c-hold',
    ]);
  });

  it('should send the references that belong to the kind of each column and nothing else', () => {
    const [code, , hold] = draftToSavePayload(persistedDraft()).columns;

    expect(code).toStrictEqual({
      id: 'c-code',
      kind: ColumnKind.CONDITION,
      fieldId: 'f-code',
      operatorId: 'o-eq',
      allowedValues: ['A-1', 'B-2'],
    });
    expect(hold).toStrictEqual({ id: 'c-hold', kind: ColumnKind.ACTION, actionTypeId: 'a-hold' });
  });

  it('should leave allowedValues out of a column that declares none', () => {
    const state = draftToSavePayload(persistedDraft()).columns[1];

    expect('allowedValues' in state).toBe(false);
  });

  it('should send a condition cell as value and an action cell as parameters', () => {
    const [first] = draftToSavePayload(persistedDraft()).rows;

    expect(first.cells).toStrictEqual([
      { columnId: 'c-code', value: 'A-1', values: null },
      { columnId: 'c-hold', parameters: { days: 7 } },
    ]);
  });

  it('should send no cell for an absent one, so the server reads "any value"', () => {
    const [, second] = draftToSavePayload(persistedDraft()).rows;

    expect(second.cells).toStrictEqual([{ columnId: 'c-code', value: 'B-2', values: null }]);
  });

  it('should list the cells of a row in column order whatever the order they were filled in', () => {
    const draft = persistedDraft();
    const [first] = draft.rows;
    draft.rows[0] = {
      ...first,
      cells: { 'c-hold': first.cells['c-hold'], 'c-code': first.cells['c-code'] },
    };

    const [payloadRow] = draftToSavePayload(draft).rows;

    expect(payloadRow.cells.map((cell) => cell.columnId)).toEqual(['c-code', 'c-hold']);
  });

  it('should drop the cells of a column the editor removed', () => {
    const draft = persistedDraft();
    draft.columns = draft.columns.filter((column) => column.id !== 'c-hold');

    const [first] = draftToSavePayload(draft).rows;

    expect(first.cells.map((cell) => cell.columnId)).toEqual(['c-code']);
  });

  it('should send the active flag, the entity, the id and the name untouched', () => {
    const payload = draftToSavePayload(persistedDraft());

    expect(payload).toMatchObject({ id: 'd-1', entityId: 'e-1', name: 'Routing' });
    expect(payload.rows.map((row) => row.isActive)).toEqual([true, false]);
  });

  it('should send the description, keeping its inner line breaks', () => {
    const draft = persistedDraft();
    draft.description = 'First line\n\nThird line';

    expect(draftToSavePayload(draft).description).toBe('First line\n\nThird line');
  });

  it('should send a blank or whitespace-only description as null', () => {
    const empty = { ...persistedDraft(), description: '' };
    const spaces = { ...persistedDraft(), description: ' \n  \t ' };

    expect(draftToSavePayload(empty).description).toBeNull();
    expect(draftToSavePayload(spaces).description).toBeNull();
  });

  it('should send the stops-evaluation flag of every row', () => {
    const payload = draftToSavePayload(persistedDraft());

    expect(payload.rows.map((row) => row.isStopsEvaluation)).toEqual([false, true]);
  });

  it('should keep a present cell of an operator without value, which is how "exists" is sent', () => {
    const draft = persistedDraft();
    draft.columns.push({
      id: 'c-exists',
      kind: ColumnKind.CONDITION,
      fieldId: 'f-code',
      operatorId: 'o-exists',
      actionTypeId: null,
      allowedValues: null,
    });
    draft.rows[0].cells['c-exists'] = { value: null, values: null, parameters: null };

    const [first] = draftToSavePayload(draft).rows;

    expect(first.cells.find((cell) => cell.columnId === 'c-exists')).toStrictEqual({
      columnId: 'c-exists',
      value: null,
      values: null,
    });
  });

  it('should send the elements of a list cell as values and no value', () => {
    const draft = listDraft(['A-1', 'B-2']);

    expect(draftToSavePayload(draft).rows[0].cells).toStrictEqual([
      { columnId: 'c-list', value: null, values: ['A-1', 'B-2'] },
    ]);
  });
});

describe('definitionDirtyParts', () => {
  function edited(change: (draft: DefinitionDraft) => void): DefinitionDraft {
    const draft = persistedDraft();
    change(draft);
    return draft;
  }

  it('should report nothing for an untouched draft', () => {
    expect(definitionDirtyParts(persistedDraft(), persistedDraft())).toEqual({
      structure: false,
      rows: false,
    });
  });

  it('should report structure only for a new name', () => {
    const current = edited((draft) => (draft.name = 'Other'));

    expect(definitionDirtyParts(persistedDraft(), current)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('should report structure only for a changed description', () => {
    const current = edited((draft) => (draft.description = 'Routes by code and region'));

    expect(definitionDirtyParts(persistedDraft(), current)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('should not report a description that only changes from empty to whitespace', () => {
    const original = { ...persistedDraft(), description: '' };
    const current = { ...persistedDraft(), description: '  ' };

    expect(definitionDirtyParts(original, current)).toEqual({ structure: false, rows: false });
  });

  it('should report structure only for a changed allowed-values list', () => {
    const current = edited((draft) => (draft.columns[0].allowedValues = ['A-1']));

    expect(definitionDirtyParts(persistedDraft(), current)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('should report structure only for reordered columns', () => {
    const current = edited((draft) => draft.columns.reverse());

    expect(definitionDirtyParts(persistedDraft(), current)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('should report rows only for an edited cell value', () => {
    const current = edited((draft) => (draft.rows[0].cells['c-code'].value = 'A-2'));

    expect(definitionDirtyParts(persistedDraft(), current)).toEqual({
      structure: false,
      rows: true,
    });
  });

  it('should report rows only for an edited list cell, and nothing for an equal copy of it', () => {
    const original = listDraft(['A-1', 'B-2']);
    const copy = structuredClone(original);

    expect(definitionDirtyParts(original, copy)).toEqual({ structure: false, rows: false });

    for (const values of [['A-1'], ['B-2', 'A-1'], ['A-1', 'B-2', 'C-3'], null]) {
      const edited = structuredClone(original);
      edited.rows[0].cells['c-list'] = { value: null, values, parameters: null };

      expect(definitionDirtyParts(original, edited)).toEqual({ structure: false, rows: true });
    }
  });

  it('should report rows only for an edited action parameter', () => {
    const current = edited(
      (draft) =>
        (draft.rows[0].cells['c-hold'] = { value: null, values: null, parameters: { days: 8 } }),
    );

    expect(definitionDirtyParts(persistedDraft(), current)).toEqual({
      structure: false,
      rows: true,
    });
  });

  it('should ignore the key order of an action parameters object', () => {
    const original = edited(
      (draft) =>
        (draft.rows[0].cells['c-hold'] = {
          value: null,
          values: null,
          parameters: { days: 7, text: 'x' },
        }),
    );
    const current = edited(
      (draft) =>
        (draft.rows[0].cells['c-hold'] = {
          value: null,
          values: null,
          parameters: { text: 'x', days: 7 },
        }),
    );

    expect(definitionDirtyParts(original, current)).toEqual({ structure: false, rows: false });
  });

  it('should report rows only when the stops-evaluation flag of a row is toggled', () => {
    const toggled = edited((draft) => (draft.rows[0].isStopsEvaluation = true));

    expect(definitionDirtyParts(persistedDraft(), toggled)).toEqual({
      structure: false,
      rows: true,
    });
  });

  it('should report rows only for the active flag, a new row and a reordered row', () => {
    const toggled = edited((draft) => (draft.rows[0].isActive = false));
    const appended = edited((draft) =>
      draft.rows.push({ id: 'r-3', isActive: true, isStopsEvaluation: false, cells: {} }),
    );
    const reordered = edited((draft) => draft.rows.reverse());

    for (const current of [toggled, appended, reordered]) {
      expect(definitionDirtyParts(persistedDraft(), current)).toEqual({
        structure: false,
        rows: true,
      });
    }
  });

  it('should report rows when a cell is added or removed', () => {
    const added = edited(
      (draft) =>
        (draft.rows[1].cells['c-state'] = { value: 'NEW', values: null, parameters: null }),
    );
    const removed = edited((draft) => delete draft.rows[0].cells['c-code']);

    expect(definitionDirtyParts(persistedDraft(), added).rows).toBe(true);
    expect(definitionDirtyParts(persistedDraft(), removed).rows).toBe(true);
  });

  it('should report structure alone when a column is deleted with its cells', () => {
    const current = edited((draft) => {
      draft.columns = draft.columns.filter((column) => column.id !== 'c-hold');
      delete draft.rows[0].cells['c-hold'];
    });

    expect(definitionDirtyParts(persistedDraft(), current)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('should report both when a new column already has cells filled in', () => {
    const current = edited((draft) => {
      draft.columns.push({
        id: 'c-amount',
        kind: ColumnKind.CONDITION,
        fieldId: 'f-amount',
        operatorId: 'o-eq',
        actionTypeId: null,
        allowedValues: null,
      });
      draft.rows[0].cells['c-amount'] = { value: '5', values: null, parameters: null };
    });

    expect(definitionDirtyParts(persistedDraft(), current)).toEqual({
      structure: true,
      rows: true,
    });
  });

  it('should report a new definition as structure, and as rows only when it carries rows', () => {
    const withoutRows = emptyDraft('e-1', 'd-new');
    const withRows = {
      ...withoutRows,
      rows: [{ id: 'r-1', isActive: true, isStopsEvaluation: false, cells: {} }],
    };

    expect(definitionDirtyParts(null, withoutRows)).toEqual({ structure: true, rows: false });
    expect(definitionDirtyParts(null, withRows)).toEqual({ structure: true, rows: true });
  });
});

describe('conditionControlKind', () => {
  const control = (
    valueType: ValueType,
    valueKind = ValueKind.SINGLE,
    allowedValues: string[] | null = null,
  ) => conditionControlKind({ valueType, valueKind, allowedValues });

  it('should pick the control by the value type of the field', () => {
    expect(control(ValueType.TEXT)).toBe(CELL_CONTROL.TEXT);
    expect(control(ValueType.NUMBER)).toBe(CELL_CONTROL.NUMBER);
    expect(control(ValueType.OPTIONS)).toBe(CELL_CONTROL.OPTIONS);
    expect(control(ValueType.REFERENCE)).toBe(CELL_CONTROL.REFERENCE);
  });

  it('should offer the allowed values as a selection list for TEXT and NUMBER', () => {
    expect(control(ValueType.TEXT, ValueKind.SINGLE, ['1', '2'])).toBe(CELL_CONTROL.ALLOWED_VALUES);
    expect(control(ValueType.NUMBER, ValueKind.SINGLE, ['1', '2'])).toBe(
      CELL_CONTROL.ALLOWED_VALUES,
    );
  });

  it('should not turn an empty allowed-values list into a selection list', () => {
    expect(control(ValueType.TEXT, ValueKind.SINGLE, [])).toBe(CELL_CONTROL.TEXT);
  });

  it('should use a toggle for an operator that takes no value, whatever else the column says', () => {
    expect(control(ValueType.TEXT, ValueKind.NONE)).toBe(CELL_CONTROL.TOGGLE);
    expect(control(ValueType.REFERENCE, ValueKind.NONE, ['1'])).toBe(CELL_CONTROL.TOGGLE);
  });

  it('should use a list input for an operator that takes a list, whatever else the column says', () => {
    expect(control(ValueType.TEXT, ValueKind.LIST)).toBe(CELL_CONTROL.LIST);
    expect(control(ValueType.NUMBER, ValueKind.LIST, ['1', '2'])).toBe(CELL_CONTROL.LIST);
    expect(control(ValueType.OPTIONS, ValueKind.LIST)).toBe(CELL_CONTROL.LIST);
    expect(control(ValueType.REFERENCE, ValueKind.LIST)).toBe(CELL_CONTROL.LIST);
  });
});

describe('conditionControlKind of a BOOLEAN field', () => {
  const control = (valueKind: ValueKind, allowedValues: string[] | null = null) =>
    conditionControlKind({ valueType: ValueType.BOOLEAN, valueKind, allowedValues });

  it('should use the yes/no control for an operator that takes one value', () => {
    expect(control(ValueKind.SINGLE)).toBe(CELL_CONTROL.BOOLEAN);
  });

  it('should keep the yes/no control whatever allowed values the column carries', () => {
    expect(control(ValueKind.SINGLE, ['x', 'y'])).toBe(CELL_CONTROL.BOOLEAN);
  });

  it('should still let the operator shape win for a value-less or list operator', () => {
    expect(control(ValueKind.NONE)).toBe(CELL_CONTROL.TOGGLE);
    expect(control(ValueKind.LIST)).toBe(CELL_CONTROL.LIST);
  });
});

describe('operatorsForField', () => {
  const codes = (fieldId: string | null) =>
    operatorsForField(catalog, fieldId).map((operator) => operator.code);

  it('should offer only EQUALS and NOT_EQUALS for a BOOLEAN field', () => {
    expect(codes('f-urgent')).toEqual(['EQUALS', 'NOT_EQUALS']);
  });

  it('should also offer the operator the column holds, and no other refused one', () => {
    const held = (heldId: string | null) =>
      operatorsForField(catalog, 'f-urgent', heldId).map((operator) => operator.code);

    expect(held('o-in')).toEqual(['EQUALS', 'NOT_EQUALS', 'IN']);
    expect(held('o-eq')).toEqual(['EQUALS', 'NOT_EQUALS']);
    expect(held(null)).toEqual(['EQUALS', 'NOT_EQUALS']);
  });

  it('should offer every operator that declares the type for a TEXT field', () => {
    expect(codes('f-code')).toEqual(['EQUALS', 'NOT_EQUALS', 'EXISTS', 'IN']);
  });

  it('should offer every operator while no field is chosen or the field is unknown', () => {
    expect(codes(null)).toEqual(['EQUALS', 'NOT_EQUALS', 'EXISTS', 'IN']);
    expect(codes('f-gone')).toEqual(['EQUALS', 'NOT_EQUALS', 'EXISTS', 'IN']);
  });
});

describe('parameterControlKind', () => {
  it('should map every parameter type to its own control', () => {
    expect(parameterControlKind('TEXT')).toBe(CELL_CONTROL.TEXT);
    expect(parameterControlKind('MULTILINE_TEXT')).toBe(CELL_CONTROL.MULTILINE_TEXT);
    expect(parameterControlKind('NUMBER')).toBe(CELL_CONTROL.NUMBER);
    expect(parameterControlKind('OPTIONS')).toBe(CELL_CONTROL.OPTIONS);
    expect(parameterControlKind('REFERENCE')).toBe(CELL_CONTROL.REFERENCE);
    expect(parameterControlKind('EMAIL_LIST')).toBe(CELL_CONTROL.EMAIL_LIST);
  });
});

describe('actionParameters', () => {
  it('should return the declared parameters in declaration order', () => {
    const note = catalog.actionTypes.find((actionType) => actionType.code === 'NOTE')!;

    expect(actionParameters(note).map((parameter) => parameter.code)).toEqual(['text', 'days']);
  });

  it('should return an empty list for an action type that declares none', () => {
    const fail = catalog.actionTypes.find((actionType) => actionType.code === 'FAIL')!;

    expect(actionParameters(fail)).toEqual([]);
  });
});

describe('validateDraft', () => {
  it('should accept the persisted definition', () => {
    expect(issuesOf(persistedDraft())).toEqual([]);
  });

  describe('name and columns', () => {
    it('should reject a blank name and a name over 128 characters', () => {
      const blank = { ...persistedDraft(), name: '   ' };
      const long = { ...persistedDraft(), name: 'x'.repeat(129) };
      const limit = { ...persistedDraft(), name: 'x'.repeat(128) };

      expect(codesOf(blank)).toEqual([DRAFT_ISSUE.NAME_INVALID]);
      expect(codesOf(long)).toEqual([DRAFT_ISSUE.NAME_INVALID]);
      expect(codesOf(limit)).toEqual([]);
    });

    it('should flag a column that points at nothing in the catalog, and not judge its cells', () => {
      const draft = persistedDraft();
      draft.columns[0].fieldId = 'f-gone';

      expect(issuesOf(draft)).toEqual([
        { code: DRAFT_ISSUE.COLUMN_INCOMPLETE, columnId: 'c-code' },
      ]);
    });

    it('should flag a column with no operator and an action column with no action type', () => {
      const draft = persistedDraft();
      draft.columns[1].operatorId = null;
      draft.columns[2].actionTypeId = null;

      expect(issuesOf(draft)).toEqual([
        { code: DRAFT_ISSUE.COLUMN_INCOMPLETE, columnId: 'c-state' },
        { code: DRAFT_ISSUE.COLUMN_INCOMPLETE, columnId: 'c-hold' },
      ]);
    });

    it('should flag, at column level, an operator that does not accept the type of its field', () => {
      const draft = persistedDraft();
      draft.columns.push({
        id: 'c-urgent',
        kind: ColumnKind.CONDITION,
        fieldId: 'f-urgent',
        operatorId: 'o-in',
        actionTypeId: null,
        allowedValues: null,
      });

      expect(issuesOf(draft)).toEqual([
        { code: DRAFT_ISSUE.OPERATOR_TYPE_MISMATCH, columnId: 'c-urgent' },
      ]);

      draft.columns[3].operatorId = 'o-eq';

      expect(issuesOf(draft)).toEqual([]);
    });

    it('should reject allowed values on an operator that takes no value', () => {
      const draft = persistedDraft();
      draft.columns[0].operatorId = 'o-exists';

      expect(codesOf(draft)).toContain(DRAFT_ISSUE.ALLOWED_VALUES_FORBIDDEN);
    });

    it('should reject allowed values on an OPTIONS field', () => {
      const draft = persistedDraft();
      draft.columns[1].allowedValues = ['X'];

      expect(issuesOf(draft)).toContainEqual({
        code: DRAFT_ISSUE.ALLOWED_VALUES_FORBIDDEN,
        columnId: 'c-state',
      });
    });

    it('should reject allowed values that are empty, blank or repeated', () => {
      for (const allowedValues of [[], ['A', ' '], ['A', 'A']]) {
        const draft = persistedDraft();
        draft.columns[0].allowedValues = allowedValues;
        draft.rows.forEach((row) => delete row.cells['c-code']);

        expect(issuesOf(draft)).toEqual([
          { code: DRAFT_ISSUE.ALLOWED_VALUES_INVALID, columnId: 'c-code' },
        ]);
      }
    });
  });

  describe('condition cells', () => {
    it('should require a value when the operator takes one, an empty string counting as none', () => {
      for (const value of [null, '']) {
        const draft = persistedDraft();
        draft.rows[0].cells['c-code'] = { value, values: null, parameters: null };

        expect(issuesOf(draft)).toEqual([
          { code: DRAFT_ISSUE.VALUE_REQUIRED, columnId: 'c-code', rowId: 'r-1' },
        ]);
      }
    });

    it('should forbid a value when the operator takes none', () => {
      const draft = persistedDraft();
      draft.columns[1].operatorId = 'o-exists';
      draft.rows[0].cells['c-state'] = { value: 'X', values: null, parameters: null };

      expect(issuesOf(draft)).toEqual([
        { code: DRAFT_ISSUE.VALUE_FORBIDDEN, columnId: 'c-state', rowId: 'r-1' },
      ]);
    });

    it('should accept a present cell with no value for an operator that takes none', () => {
      const draft = persistedDraft();
      draft.columns[1].operatorId = 'o-exists';
      draft.rows[0].cells['c-state'] = { value: null, values: null, parameters: null };

      expect(issuesOf(draft)).toEqual([]);
    });

    it('should reject a value outside the allowed values of its column', () => {
      const draft = persistedDraft();
      draft.rows[0].cells['c-code'] = { value: 'Z-9', values: null, parameters: null };

      expect(issuesOf(draft)).toEqual([
        { code: DRAFT_ISSUE.VALUE_NOT_ALLOWED, columnId: 'c-code', rowId: 'r-1' },
      ]);
    });

    it('should reject a value that is not a number for a NUMBER field', () => {
      const draft = persistedDraft();
      draft.columns.push({
        id: 'c-amount',
        kind: ColumnKind.CONDITION,
        fieldId: 'f-amount',
        operatorId: 'o-eq',
        actionTypeId: null,
        allowedValues: null,
      });

      for (const value of ['abc', ' ', 'Infinity']) {
        draft.rows[0].cells['c-amount'] = { value, values: null, parameters: null };

        expect(issuesOf(draft)).toContainEqual({
          code: DRAFT_ISSUE.VALUE_NOT_NUMBER,
          columnId: 'c-amount',
          rowId: 'r-1',
        });
      }

      for (const value of ['5', '-2.5', '1e3']) {
        draft.rows[0].cells['c-amount'] = { value, values: null, parameters: null };

        expect(issuesOf(draft)).toEqual([]);
      }
    });

    it('should accept only true or false for a BOOLEAN field', () => {
      const draft = persistedDraft();
      draft.columns.push({
        id: 'c-urgent',
        kind: ColumnKind.CONDITION,
        fieldId: 'f-urgent',
        operatorId: 'o-eq',
        actionTypeId: null,
        allowedValues: null,
      });

      for (const value of ['yes', 'TRUE', '1', ' true']) {
        draft.rows[0].cells['c-urgent'] = { value, values: null, parameters: null };

        expect(issuesOf(draft)).toEqual([
          { code: DRAFT_ISSUE.VALUE_NOT_BOOLEAN, columnId: 'c-urgent', rowId: 'r-1' },
        ]);
      }

      for (const value of ['true', 'false']) {
        draft.rows[0].cells['c-urgent'] = { value, values: null, parameters: null };

        expect(issuesOf(draft)).toEqual([]);
      }
    });

    it('should reject a value over 255 characters and accept exactly 255', () => {
      const draft = persistedDraft();
      draft.columns[0].allowedValues = null;
      draft.rows[0].cells['c-code'] = { value: 'x'.repeat(256), values: null, parameters: null };

      expect(codesOf(draft)).toEqual([DRAFT_ISSUE.VALUE_TOO_LONG]);

      draft.rows[0].cells['c-code'] = { value: 'x'.repeat(255), values: null, parameters: null };

      expect(codesOf(draft)).toEqual([]);
    });

    it('should forbid values on an operator that takes none or a single value', () => {
      for (const operatorId of ['o-exists', 'o-eq']) {
        const draft = listDraft(['A-1']);
        draft.columns[0].operatorId = operatorId;
        // A `SINGLE` cell also carries its value, so the only thing wrong is the list beside it.
        draft.rows[0].cells['c-list'].value = operatorId === 'o-eq' ? 'A-1' : null;

        expect(issuesOf(draft)).toEqual([
          { code: DRAFT_ISSUE.VALUE_FORBIDDEN, columnId: 'c-list', rowId: 'r-1' },
        ]);
      }
    });

    it('should accept an empty values list for the operators that take no list', () => {
      const draft = listDraft([]);
      draft.columns[0].operatorId = 'o-eq';
      draft.rows[0].cells['c-list'] = { value: 'A-1', values: [], parameters: null };

      expect(issuesOf(draft)).toEqual([]);
    });

    it('should forbid a single value on an operator that takes a list', () => {
      const draft = listDraft(['A-1']);
      draft.rows[0].cells['c-list'] = { value: 'A-1', values: ['A-1'], parameters: null };

      expect(issuesOf(draft)).toEqual([
        { code: DRAFT_ISSUE.VALUE_FORBIDDEN, columnId: 'c-list', rowId: 'r-1' },
      ]);
    });

    describe('list cells', () => {
      const listIssues = (draft: DefinitionDraft) => issuesOf(draft);

      it('should accept a list with one element or more', () => {
        expect(listIssues(listDraft(['A-1']))).toEqual([]);
        expect(listIssues(listDraft(['A-1', 'B-2', 'C-3']))).toEqual([]);
      });

      it('should require at least one element, an absent list and an empty one both counting', () => {
        for (const values of [null, []]) {
          expect(listIssues(listDraft(values))).toEqual([
            { code: DRAFT_ISSUE.VALUES_REQUIRED, columnId: 'c-list', rowId: 'r-1' },
          ]);
        }
      });

      it('should reject an empty element inside a non-empty list', () => {
        expect(listIssues(listDraft(['A-1', '']))).toEqual([
          { code: DRAFT_ISSUE.VALUE_BLANK, columnId: 'c-list', rowId: 'r-1' },
        ]);
      });

      it('should judge each element with the checks of a single value', () => {
        expect(codesOf(listDraft(['A-1', 'x'.repeat(256)]))).toEqual([DRAFT_ISSUE.VALUE_TOO_LONG]);
        expect(codesOf(listDraft(['x'.repeat(255)]))).toEqual([]);
      });

      it('should reject an element that is not a number for a NUMBER field', () => {
        const draft = listDraft(['1', '2.5']);
        draft.columns[0].fieldId = 'f-amount';

        expect(codesOf(draft)).toEqual([]);

        draft.rows[0].cells['c-list'] = { value: null, values: ['1', 'abc'], parameters: null };

        expect(issuesOf(draft)).toEqual([
          { code: DRAFT_ISSUE.VALUE_NOT_NUMBER, columnId: 'c-list', rowId: 'r-1' },
        ]);
      });

      it('should reject an element outside the allowed values of its column', () => {
        const draft = listDraft(['A-1', 'B-2']);
        draft.columns[0].allowedValues = ['A-1', 'B-2'];

        expect(codesOf(draft)).toEqual([]);

        draft.rows[0].cells['c-list'] = { value: null, values: ['A-1', 'Z-9'], parameters: null };

        expect(issuesOf(draft)).toEqual([
          { code: DRAFT_ISSUE.VALUE_NOT_ALLOWED, columnId: 'c-list', rowId: 'r-1' },
        ]);
      });

      it('should still refuse allowed values on an OPTIONS list, whose codes the server resolves', () => {
        const draft = listDraft(['OPEN', 'GONE']);
        draft.columns[0].fieldId = 'f-state';
        draft.columns[0].allowedValues = ['OTHER'];

        expect(codesOf(draft)).toEqual([DRAFT_ISSUE.ALLOWED_VALUES_FORBIDDEN]);
      });
    });

    it('should accept a row with no cells, since an absent cell means any value', () => {
      const draft = persistedDraft();
      draft.rows[1].cells = {};

      expect(issuesOf(draft)).toEqual([]);
    });
  });

  describe('action cells', () => {
    function withCell(
      actionTypeId: string,
      parameters: Record<string, unknown> | null,
    ): DefinitionDraft {
      const draft = emptyDraft('e-1', 'd-1');
      draft.name = 'Actions';
      draft.columns = [
        {
          id: 'c-act',
          kind: ColumnKind.ACTION,
          fieldId: null,
          operatorId: null,
          actionTypeId,
          allowedValues: null,
        },
      ];
      draft.rows = [
        {
          id: 'r-1',
          isActive: true,
          isStopsEvaluation: false,
          cells: { 'c-act': { value: null, values: null, parameters } },
        },
      ];
      return draft;
    }

    const issue = (code: string, parameterCode: string) => ({
      code,
      columnId: 'c-act',
      rowId: 'r-1',
      parameterCode,
    });

    it('should require every required parameter, a missing key and an empty string both counting', () => {
      for (const parameters of [{}, null, { days: '' }, { days: null }]) {
        expect(issuesOf(withCell('a-hold', parameters))).toEqual([
          issue(DRAFT_ISSUE.PARAMETER_REQUIRED, 'days'),
        ]);
      }
    });

    it('should let an optional parameter stay empty', () => {
      expect(issuesOf(withCell('a-note', {}))).toEqual([]);
    });

    it('should accept a present action cell of an action type with no parameters', () => {
      expect(issuesOf(withCell('a-fail', null))).toEqual([]);
    });

    it('should require a finite number for a NUMBER parameter', () => {
      for (const days of ['7', Number.NaN, Number.POSITIVE_INFINITY]) {
        expect(issuesOf(withCell('a-hold', { days }))).toEqual([
          issue(DRAFT_ISSUE.PARAMETER_INVALID, 'days'),
        ]);
      }

      expect(issuesOf(withCell('a-hold', { days: 0 }))).toEqual([]);
      expect(issuesOf(withCell('a-hold', { days: 7 }))).toEqual([]);
    });

    it('should require a string for a TEXT parameter', () => {
      expect(issuesOf(withCell('a-note', { text: 5 }))).toEqual([
        issue(DRAFT_ISSUE.PARAMETER_INVALID, 'text'),
      ]);
      expect(issuesOf(withCell('a-note', { text: 'hi' }))).toEqual([]);
    });

    it('should require a string code for OPTIONS and REFERENCE parameters', () => {
      expect(issuesOf(withCell('a-move', { stateCode: 3 }))).toEqual([
        issue(DRAFT_ISSUE.PARAMETER_INVALID, 'stateCode'),
      ]);
      expect(issuesOf(withCell('a-associate', { partnerCode: ['P-1'] }))).toEqual([
        issue(DRAFT_ISSUE.PARAMETER_INVALID, 'partnerCode'),
      ]);
      expect(issuesOf(withCell('a-move', { stateCode: 'OPEN' }))).toEqual([]);
      expect(issuesOf(withCell('a-associate', { partnerCode: 'P-1' }))).toEqual([]);
    });

    it('should require an email list that is non-empty, valid and without repeats', () => {
      const invalid: unknown[] = [
        [],
        'a@b.com',
        ['1@contoso.com', 'not-an-email'],
        ['a@b.com', 'a@b.com'],
        ['a@b.com', 5],
      ];

      for (const recipients of invalid) {
        expect(issuesOf(withCell('a-forward', { recipients }))).toEqual([
          issue(DRAFT_ISSUE.PARAMETER_INVALID, 'recipients'),
        ]);
      }

      expect(
        issuesOf(withCell('a-forward', { recipients: ['1@contoso.com', '2@contoso.com'] })),
      ).toEqual([]);
    });
  });

  it('should report every problem at once, name first, then columns, then cells by row', () => {
    const draft = persistedDraft();
    draft.name = '';
    draft.columns[1].operatorId = null;
    draft.rows[1].cells['c-code'] = { value: 'Z-9', values: null, parameters: null };

    expect(codesOf(draft)).toEqual([
      DRAFT_ISSUE.NAME_INVALID,
      DRAFT_ISSUE.COLUMN_INCOMPLETE,
      DRAFT_ISSUE.VALUE_NOT_ALLOWED,
    ]);
  });
});

describe('moveItem', () => {
  it('should move an item and keep every element exactly once', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c']);
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
  });

  it('should return a new array and leave the original untouched, so a failed save can restore it', () => {
    const original = ['a', 'b', 'c'];
    const moved = moveItem(original, 2, 0);

    expect(moved).not.toBe(original);
    expect(original).toEqual(['a', 'b', 'c']);
  });

  it('should return the same order for a drop where it started', () => {
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'b', 'c']);
  });
});

describe('cellDisplayText', () => {
  const labels: Record<string, string> = { OPEN: 'Open', 'P-1': 'Acme Ltd' };
  const labelOf = (code: string) => labels[code];
  const columnOf = (draft: DefinitionDraft, id: string) =>
    draft.columns.find((column) => column.id === id)!;

  it('should show nothing for an absent cell', () => {
    const draft = persistedDraft();

    expect(cellDisplayText(undefined, columnOf(draft, 'c-code'), catalog, labelOf)).toBe('');
  });

  it('should show the stored text of a TEXT condition', () => {
    const draft = persistedDraft();

    expect(
      cellDisplayText(draft.rows[0].cells['c-code'], columnOf(draft, 'c-code'), catalog, labelOf),
    ).toBe('A-1');
  });

  it('should show the label of a stored option code, and the code itself when it has no label', () => {
    const draft = persistedDraft();
    const state = columnOf(draft, 'c-state');

    expect(
      cellDisplayText({ value: 'OPEN', values: null, parameters: null }, state, catalog, labelOf),
    ).toBe('Open');
    expect(
      cellDisplayText({ value: 'GONE', values: null, parameters: null }, state, catalog, labelOf),
    ).toBe('GONE');
  });

  it('should resolve the stored text of a BOOLEAN cell through the label lookup', () => {
    const draft = persistedDraft();
    const urgentColumn = {
      ...columnOf(draft, 'c-state'),
      id: 'c-urgent',
      fieldId: 'f-urgent',
      operatorId: 'o-eq',
    };
    const yesNo = (code: string, target: unknown) =>
      JSON.stringify(target) === JSON.stringify({ fieldCode: 'IS_URGENT' })
        ? { true: 'Yes', false: 'No' }[code]
        : undefined;

    expect(
      cellDisplayText(
        { value: 'true', values: null, parameters: null },
        urgentColumn,
        catalog,
        yesNo,
      ),
    ).toBe('Yes');
    expect(
      cellDisplayText(
        { value: 'false', values: null, parameters: null },
        urgentColumn,
        catalog,
        yesNo,
      ),
    ).toBe('No');
  });

  it('should mark a present cell of an operator without value', () => {
    const draft = persistedDraft();
    draft.columns[1].operatorId = 'o-exists';

    expect(
      cellDisplayText(
        { value: null, values: null, parameters: null },
        columnOf(draft, 'c-state'),
        catalog,
        labelOf,
      ),
    ).toBe('✓');
  });

  it('should show an action cell as its labelled parameters', () => {
    const draft = persistedDraft();

    expect(
      cellDisplayText(draft.rows[0].cells['c-hold'], columnOf(draft, 'c-hold'), catalog, labelOf),
    ).toBe('Days: 7');
  });

  it('should join the parameters, resolve option labels and list emails', () => {
    const draft = emptyDraft('e-1', 'd-1');
    draft.columns = [
      {
        id: 'c-forward',
        kind: ColumnKind.ACTION,
        fieldId: null,
        operatorId: null,
        actionTypeId: 'a-forward',
        allowedValues: null,
      },
      {
        id: 'c-associate',
        kind: ColumnKind.ACTION,
        fieldId: null,
        operatorId: null,
        actionTypeId: 'a-associate',
        allowedValues: null,
      },
      {
        id: 'c-note',
        kind: ColumnKind.ACTION,
        fieldId: null,
        operatorId: null,
        actionTypeId: 'a-note',
        allowedValues: null,
      },
    ];

    expect(
      cellDisplayText(
        { value: null, values: null, parameters: { recipients: ['a@b.com', 'c@d.com'] } },
        draft.columns[0],
        catalog,
        labelOf,
      ),
    ).toBe('Recipients: a@b.com, c@d.com');
    expect(
      cellDisplayText(
        { value: null, values: null, parameters: { partnerCode: 'P-1' } },
        draft.columns[1],
        catalog,
        labelOf,
      ),
    ).toBe('Partner: Acme Ltd');
    expect(
      cellDisplayText(
        { value: null, values: null, parameters: { days: 2, text: 'hi' } },
        draft.columns[2],
        catalog,
        labelOf,
      ),
    ).toBe('Text: hi; Days: 2');
  });

  it('should mark a present action cell of an action type with no parameters', () => {
    const draft = persistedDraft();
    const failColumn = {
      ...columnOf(draft, 'c-hold'),
      id: 'c-fail',
      actionTypeId: 'a-fail',
    };

    expect(
      cellDisplayText(
        { value: null, values: null, parameters: null },
        failColumn,
        catalog,
        labelOf,
      ),
    ).toBe('✓');
  });
});

describe('cellDisplayText of a list cell', () => {
  const labels: Record<string, string> = { OPEN: 'Open', 'P-1': 'Acme Ltd' };
  const labelOf = (code: string) => labels[code];
  const display = (draft: DefinitionDraft) =>
    cellDisplayText(draft.rows[0].cells['c-list'], draft.columns[0], catalog, labelOf);

  it('should join the elements of a TEXT list', () => {
    expect(display(listDraft(['A-1', 'B-2']))).toBe('A-1, B-2');
  });

  it('should show each element of an OPTIONS list through its label, keeping an unknown code', () => {
    const draft = listDraft(['OPEN', 'GONE']);
    draft.columns[0].fieldId = 'f-state';

    expect(display(draft)).toBe('Open, GONE');
  });

  it('should show each element of a REFERENCE list through its label', () => {
    const draft = listDraft(['P-1']);
    draft.columns[0].fieldId = 'f-partner';

    expect(display(draft)).toBe('Acme Ltd');
  });

  it('should show nothing for a list cell with no elements', () => {
    expect(display(listDraft([]))).toBe('');
  });
});

describe('isValidEmail', () => {
  it('should accept an address with a local part, an at sign and a dotted domain', () => {
    expect(isValidEmail('ops@example.com')).toBe(true);
  });

  it('should reject text without an at sign, without a dotted domain or with spaces', () => {
    expect(isValidEmail('ops')).toBe(false);
    expect(isValidEmail('ops@example')).toBe(false);
    expect(isValidEmail('o ps@example.com')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });
});

describe('columnLabel', () => {
  it('should name a condition column by its field and its operator', () => {
    const draft = persistedDraft();

    expect(columnLabel(draft.columns[1], catalog)).toBe('State equals');
  });

  it('should name an action column by its action type', () => {
    const draft = persistedDraft();

    expect(columnLabel(draft.columns[2], catalog)).toBe('Hold');
  });

  it('should be empty while a column has not picked everything it needs', () => {
    const draft = persistedDraft();

    expect(columnLabel({ ...draft.columns[0], operatorId: null }, catalog)).toBe('');
    expect(columnLabel({ ...draft.columns[2], actionTypeId: 'a-gone' }, catalog)).toBe('');
  });
});

describe('canRestrictValues', () => {
  it('should allow a restriction for a free-value field compared to a value', () => {
    expect(canRestrictValues(ValueType.TEXT, ValueKind.SINGLE)).toBe(true);
    expect(canRestrictValues(ValueType.NUMBER, ValueKind.SINGLE)).toBe(true);
  });

  it('should allow a restriction for a list operator, where it limits each element', () => {
    expect(canRestrictValues(ValueType.TEXT, ValueKind.LIST)).toBe(true);
  });

  it('should refuse it for options and references, which already pick from a list', () => {
    expect(canRestrictValues(ValueType.OPTIONS, ValueKind.SINGLE)).toBe(false);
    expect(canRestrictValues(ValueType.REFERENCE, ValueKind.LIST)).toBe(false);
  });

  it('should refuse it when the operator takes no value', () => {
    expect(canRestrictValues(ValueType.TEXT, ValueKind.NONE)).toBe(false);
  });
});
