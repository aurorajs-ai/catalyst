import {
  AutomationRulesEngineDefinitionColumnKindEnum,
  type AutomationSaveRulesEngineDefinitionInput,
} from '@api/graphql.js';
import type {
  AutomationRulesEnginePersistedDefinition,
  AutomationRulesEnginePersistedRule,
} from './automation-rules-engine-definition.types.js';
import { automationRulesEngineBuildWritePlan } from './automation-rules-engine-write-plan.function.js';

const CONDITION = AutomationRulesEngineDefinitionColumnKindEnum.CONDITION;
const ACTION = AutomationRulesEngineDefinitionColumnKindEnum.ACTION;

/**
 * The write plan of a save (design D2/D3): what to create, update (as `Obj.diffAtomic` deltas) and
 * delete so the stored definition and its generated rules equal the payload. A plan that missed a
 * delete or an update would leave a stale rule the evaluator still runs, so each case pins one
 * observable consequence.
 */
describe('automationRulesEngineBuildWritePlan', () => {
  const persisted: AutomationRulesEnginePersistedDefinition = {
    id: 'def-1',
    entityId: 'entity-1',
    name: 'Routing',
    description: 'Routes by code',
    sort: 0,
    columns: [
      {
        id: 'c-code',
        kind: CONDITION,
        sort: 0,
        fieldId: 'f-code',
        operatorId: 'op-equals',
        actionTypeId: null,
        allowedValues: null,
      },
      {
        id: 'c-hold',
        kind: ACTION,
        sort: 1,
        fieldId: null,
        operatorId: null,
        actionTypeId: 't-hold',
        allowedValues: null,
      },
    ],
    rows: [
      {
        id: 'r-1',
        sort: 0,
        isActive: true,
        isStopsEvaluation: false,
        cells: [
          { id: 'cell-1', columnId: 'c-code', value: 'A-1', values: null, parameters: null },
          { id: 'cell-2', columnId: 'c-hold', value: null, values: null, parameters: { days: 7 } },
        ],
      },
      {
        id: 'r-2',
        sort: 1,
        isActive: true,
        isStopsEvaluation: false,
        cells: [{ id: 'cell-3', columnId: 'c-code', value: 'B-2', values: null, parameters: null }],
      },
    ],
  };

  const persistedRules: AutomationRulesEnginePersistedRule[] = [
    {
      id: 'rule-1',
      definitionRowId: 'r-1',
      name: 'Routing',
      priority: 10,
      isActive: true,
      isStopsEvaluation: false,
      conditionIds: ['cond-1'],
      actionIds: ['act-1'],
    },
    {
      id: 'rule-2',
      definitionRowId: 'r-2',
      name: 'Routing',
      priority: 20,
      isActive: true,
      isStopsEvaluation: false,
      conditionIds: ['cond-2'],
      actionIds: [],
    },
  ];

  const priorities = new Map([
    ['r-1', 10],
    ['r-2', 20],
  ]);

  /** The payload that re-sends `persisted`; each test edits a copy. */
  const unchangedPayload = (): AutomationSaveRulesEngineDefinitionInput => ({
    id: 'def-1',
    entityId: 'entity-1',
    name: 'Routing',
    description: 'Routes by code',
    columns: [
      { id: 'c-code', kind: CONDITION, fieldId: 'f-code', operatorId: 'op-equals' },
      { id: 'c-hold', kind: ACTION, actionTypeId: 't-hold' },
    ],
    rows: [
      {
        id: 'r-1',
        isActive: true,
        isStopsEvaluation: false,
        cells: [
          { columnId: 'c-code', value: 'A-1' },
          { columnId: 'c-hold', parameters: { days: 7 } },
        ],
      },
      {
        id: 'r-2',
        isActive: true,
        isStopsEvaluation: false,
        cells: [{ columnId: 'c-code', value: 'B-2' }],
      },
    ],
  });

  /** `persisted` with the first cell of row r-1 holding a list instead of a single value. */
  const persistedWithListCell = (): AutomationRulesEnginePersistedDefinition => ({
    ...persisted,
    rows: persisted.rows.map((row) =>
      row.id === 'r-1'
        ? {
            ...row,
            cells: row.cells.map((cell) =>
              cell.id === 'cell-1' ? { ...cell, value: null, values: ['A-1', 'A-2'] } : cell,
            ),
          }
        : row,
    ),
  });

  const plan = (
    desired: AutomationSaveRulesEngineDefinitionInput,
    options: {
      persisted?: AutomationRulesEnginePersistedDefinition | null;
      priorities?: Map<string, number>;
    } = {},
  ) => {
    let counter = 0;

    return automationRulesEngineBuildWritePlan({
      desired,
      persisted: options.persisted === undefined ? persisted : options.persisted,
      persistedRules: options.persisted === null ? [] : persistedRules,
      priorities: options.priorities ?? priorities,
      sortOfNewDefinition: 3,
      newId: () => `new-${++counter}`,
    });
  };

  describe('a new definition', () => {
    const created = plan(unchangedPayload(), {
      persisted: null,
      priorities: new Map([
        ['r-1', 40],
        ['r-2', 50],
      ]),
    });

    it('creates the definition at the given position, with the payload entity and name', () => {
      expect(created.createDefinition).toEqual({
        id: 'def-1',
        entityId: 'entity-1',
        name: 'Routing',
        description: 'Routes by code',
        sort: 3,
      });
      expect(created.updateDefinition).toBeNull();
    });

    it('creates columns and rows with their array position as sort', () => {
      expect(created.createColumns).toEqual([
        {
          id: 'c-code',
          definitionId: 'def-1',
          kind: CONDITION,
          sort: 0,
          fieldId: 'f-code',
          operatorId: 'op-equals',
          actionTypeId: null,
          allowedValues: null,
        },
        {
          id: 'c-hold',
          definitionId: 'def-1',
          kind: ACTION,
          sort: 1,
          fieldId: null,
          operatorId: null,
          actionTypeId: 't-hold',
          allowedValues: null,
        },
      ]);
      expect(created.createRows).toEqual([
        { id: 'r-1', definitionId: 'def-1', sort: 0, isActive: true, isStopsEvaluation: false },
        { id: 'r-2', definitionId: 'def-1', sort: 1, isActive: true, isStopsEvaluation: false },
      ]);
    });

    it('copies the stop flag of each row to the row and to its rule', () => {
      const desired = unchangedPayload();
      desired.rows[1]!.isStopsEvaluation = true;
      const flagged = plan(desired, { persisted: null });

      expect(flagged.createRows.map((row) => row.isStopsEvaluation)).toEqual([false, true]);
      expect(flagged.createRules.map((rule) => rule.isStopsEvaluation)).toEqual([false, true]);
    });

    it('creates one cell per present cell, with a generated id, and nothing for an absent one', () => {
      expect(created.createCells).toHaveLength(3);
      expect(created.createCells).toContainEqual(
        expect.objectContaining({ definitionRowId: 'r-1', columnId: 'c-code', value: 'A-1' }),
      );
      expect(created.createCells).toContainEqual(
        expect.objectContaining({
          definitionRowId: 'r-1',
          columnId: 'c-hold',
          parameters: { days: 7 },
        }),
      );
      expect(new Set(created.createCells.map((cell) => cell.id)).size).toBe(3);
    });

    it('creates one rule per row mapped as design D2 says, with the derived priority', () => {
      expect(created.createRules).toEqual([
        expect.objectContaining({
          entityId: 'entity-1',
          definitionId: 'def-1',
          definitionRowId: 'r-1',
          name: 'Routing',
          priority: 40,
          isActive: true,
          isStopsEvaluation: false,
        }),
        expect.objectContaining({
          entityId: 'entity-1',
          definitionId: 'def-1',
          definitionRowId: 'r-2',
          priority: 50,
        }),
      ]);
    });

    it('creates one condition per present condition cell and one action per present action cell', () => {
      const [rule1, rule2] = created.createRules;

      expect(created.createConditions).toEqual([
        {
          id: expect.any(String),
          ruleId: rule1!.id,
          fieldId: 'f-code',
          operatorId: 'op-equals',
          value: 'A-1',
          values: null,
        },
        {
          id: expect.any(String),
          ruleId: rule2!.id,
          fieldId: 'f-code',
          operatorId: 'op-equals',
          value: 'B-2',
          values: null,
        },
      ]);
      expect(created.createActions).toEqual([
        {
          id: expect.any(String),
          ruleId: rule1!.id,
          actionTypeId: 't-hold',
          parameters: { days: 7 },
          sort: 0,
        },
      ]);
    });

    it('deletes nothing', () => {
      expect(created.deleteRules).toEqual([]);
      expect(created.deleteRowIds).toEqual([]);
      expect(created.deleteColumnIds).toEqual([]);
      expect(created.deleteCellIds).toEqual([]);
      expect(created.deleteConditionIds).toEqual([]);
      expect(created.deleteActionIds).toEqual([]);
    });
  });

  describe('a stored definition', () => {
    it('writes nothing to the table rows when the payload equals the stored state', () => {
      const unchanged = plan(unchangedPayload());

      expect(unchanged.createDefinition).toBeNull();
      expect(unchanged.updateDefinition).toBeNull();
      expect(unchanged.createColumns).toEqual([]);
      expect(unchanged.updateColumns).toEqual([]);
      expect(unchanged.createRows).toEqual([]);
      expect(unchanged.updateRows).toEqual([]);
      expect(unchanged.createCells).toEqual([]);
      expect(unchanged.updateCells).toEqual([]);
      expect(unchanged.updateRules).toEqual([]);
      expect(unchanged.deleteRules).toEqual([]);
      expect(unchanged.deleteRowIds).toEqual([]);
      expect(unchanged.deleteColumnIds).toEqual([]);
      expect(unchanged.deleteCellIds).toEqual([]);
    });

    it('recreates the conditions and actions of every kept rule, as design D2 states', () => {
      const unchanged = plan(unchangedPayload());

      expect(unchanged.deleteConditionIds).toEqual(['cond-1', 'cond-2']);
      expect(unchanged.deleteActionIds).toEqual(['act-1']);
      expect(unchanged.createConditions.map((condition) => condition.ruleId)).toEqual([
        'rule-1',
        'rule-2',
      ]);
      expect(unchanged.createActions.map((action) => action.ruleId)).toEqual(['rule-1']);
    });

    it('updates a cell as a delta and keeps the rule id (editing a row updates its rule)', () => {
      const desired = unchangedPayload();
      desired.rows[0]!.cells[0]!.value = 'B-9';
      const edited = plan(desired);

      expect(edited.updateCells).toEqual([{ id: 'cell-1', value: 'B-9' }]);
      expect(edited.createRules).toEqual([]);
      expect(edited.createConditions).toContainEqual({
        id: expect.any(String),
        ruleId: 'rule-1',
        fieldId: 'f-code',
        operatorId: 'op-equals',
        value: 'B-9',
        values: null,
      });
    });

    it('sends the whole values list when one element changes (atomic array)', () => {
      const withList = persistedWithListCell();
      const desired = unchangedPayload();
      desired.rows[0]!.cells[0]!.value = undefined;
      desired.rows[0]!.cells[0]!.values = ['A-1', 'A-3'];
      const edited = plan(desired, { persisted: withList });

      expect(edited.updateCells).toEqual([{ id: 'cell-1', values: ['A-1', 'A-3'] }]);
    });

    it('plans no cell delta when the values list is unchanged', () => {
      const withList = persistedWithListCell();
      const desired = unchangedPayload();
      desired.rows[0]!.cells[0]!.value = undefined;
      desired.rows[0]!.cells[0]!.values = ['A-1', 'A-2'];
      const unchanged = plan(desired, { persisted: withList });

      expect(unchanged.updateCells).toEqual([]);
      expect(unchanged.createCells).toEqual([]);
    });

    it('copies the values list of a cell to the condition it generates', () => {
      const withList = persistedWithListCell();
      const desired = unchangedPayload();
      desired.rows[0]!.cells[0]!.value = undefined;
      desired.rows[0]!.cells[0]!.values = ['A-1', 'A-2'];
      const edited = plan(desired, { persisted: withList });

      expect(edited.createConditions).toContainEqual({
        id: expect.any(String),
        ruleId: 'rule-1',
        fieldId: 'f-code',
        operatorId: 'op-equals',
        value: null,
        values: ['A-1', 'A-2'],
      });
    });

    it('creates a new cell carrying its values list', () => {
      const desired = unchangedPayload();
      desired.rows[1]!.cells.push({ columnId: 'c-hold', values: ['X'] });
      const added = plan(desired);

      expect(added.createCells).toEqual([
        expect.objectContaining({ definitionRowId: 'r-2', columnId: 'c-hold', values: ['X'] }),
      ]);
    });

    it('sends the whole parameters object when one parameter changes (atomic jsonb)', () => {
      const desired = unchangedPayload();
      desired.rows[0]!.cells[1]!.parameters = { days: 7, reason: 'audit' };
      const edited = plan(desired);

      expect(edited.updateCells).toEqual([
        { id: 'cell-2', parameters: { days: 7, reason: 'audit' } },
      ]);
    });

    it('updates the definition name and the name of every rule it generated', () => {
      const edited = plan({ ...unchangedPayload(), name: 'Routing v2' });

      expect(edited.updateDefinition).toEqual({ id: 'def-1', name: 'Routing v2' });
      expect(edited.updateRules).toEqual([
        { id: 'rule-1', name: 'Routing v2' },
        { id: 'rule-2', name: 'Routing v2' },
      ]);
    });

    it('updates only the description when it changes, with no update to any rule field', () => {
      const edited = plan({ ...unchangedPayload(), description: 'Routes by code and region' });

      expect(edited.updateDefinition).toEqual({
        id: 'def-1',
        description: 'Routes by code and region',
      });
      expect(edited.updateRules).toEqual([]);
    });

    it('writes a cleared description as null, and omits it when it is unchanged', () => {
      const cleared = plan({ ...unchangedPayload(), description: null });
      const alreadyEmpty = plan(
        { ...unchangedPayload(), description: undefined },
        { persisted: { ...persisted, description: null } },
      );

      expect(cleared.updateDefinition).toEqual({ id: 'def-1', description: null });
      expect(alreadyEmpty.updateDefinition).toBeNull();
    });

    it('updates the active flag of the row and of its rule, and the rule priority', () => {
      const desired = unchangedPayload();
      desired.rows[1]!.isActive = false;
      const edited = plan(desired, {
        priorities: new Map([
          ['r-1', 10],
          ['r-2', 30],
        ]),
      });

      expect(edited.updateRows).toEqual([{ id: 'r-2', isActive: false }]);
      expect(edited.updateRules).toEqual([{ id: 'rule-2', isActive: false, priority: 30 }]);
    });

    it('updates the stop flag of the row and of its rule, and nothing when it is unchanged', () => {
      const desired = unchangedPayload();
      desired.rows[0]!.isStopsEvaluation = true;
      const edited = plan(desired);

      expect(edited.updateRows).toEqual([{ id: 'r-1', isStopsEvaluation: true }]);
      expect(edited.updateRules).toEqual([{ id: 'rule-1', isStopsEvaluation: true }]);
      expect(plan(unchangedPayload()).updateRows).toEqual([]);
      expect(plan(unchangedPayload()).updateRules).toEqual([]);
    });

    it('updates the sort of reordered columns and rows', () => {
      const desired = unchangedPayload();
      desired.columns.reverse();
      desired.rows.reverse();
      const reordered = plan(desired);

      expect(reordered.updateColumns).toEqual([
        { id: 'c-hold', sort: 0 },
        { id: 'c-code', sort: 1 },
      ]);
      expect(reordered.updateRows).toEqual([
        { id: 'r-2', sort: 0 },
        { id: 'r-1', sort: 1 },
      ]);
    });

    it('updates a column as a delta, with the whole allowed-values list', () => {
      const desired = unchangedPayload();
      desired.columns[0]!.allowedValues = ['A-1', 'B-2'];

      expect(plan(desired).updateColumns).toEqual([
        { id: 'c-code', allowedValues: ['A-1', 'B-2'] },
      ]);
    });

    it('creates a new row with its cells, its rule and its children', () => {
      const desired = unchangedPayload();
      desired.rows.push({
        id: 'r-3',
        isActive: true,
        isStopsEvaluation: false,
        cells: [{ columnId: 'c-code', value: 'C-3' }],
      });
      const added = plan(desired, {
        priorities: new Map([
          ['r-1', 10],
          ['r-2', 20],
          ['r-3', 30],
        ]),
      });

      expect(added.createRows).toEqual([
        { id: 'r-3', definitionId: 'def-1', sort: 2, isActive: true, isStopsEvaluation: false },
      ]);
      expect(added.createRules).toEqual([
        expect.objectContaining({ definitionRowId: 'r-3', priority: 30 }),
      ]);
      expect(added.createConditions.filter((c) => c.ruleId === added.createRules[0]!.id)).toEqual([
        expect.objectContaining({ value: 'C-3' }),
      ]);
    });

    it('lists the rule of a removed row, with its children, for deletion before the row', () => {
      const desired = unchangedPayload();
      desired.rows = desired.rows.filter((row) => row.id !== 'r-1');
      const removed = plan(desired, { priorities: new Map([['r-2', 10]]) });

      expect(removed.deleteRules).toEqual([
        { id: 'rule-1', conditionIds: ['cond-1'], actionIds: ['act-1'] },
      ]);
      expect(removed.deleteRowIds).toEqual(['r-1']);
      expect(removed.deleteCellIds.sort()).toEqual(['cell-1', 'cell-2']);
      expect(removed.createRules).toEqual([]);
      expect(removed.deleteConditionIds).toEqual(['cond-2']);
    });

    it('deletes a removed column with its cells and stops generating its conditions and actions', () => {
      const desired = unchangedPayload();
      desired.columns = desired.columns.filter((column) => column.id !== 'c-code');
      desired.rows.forEach((row) => {
        row.cells = row.cells.filter((cell) => cell.columnId !== 'c-code');
      });
      const removed = plan(desired);

      expect(removed.deleteColumnIds).toEqual(['c-code']);
      expect(removed.deleteCellIds.sort()).toEqual(['cell-1', 'cell-3']);
      expect(removed.createConditions).toEqual([]);
      expect(removed.createActions).toHaveLength(1);
    });

    it('deletes a stored cell that the payload leaves out: absent means any value', () => {
      const desired = unchangedPayload();
      desired.rows[1]!.cells = [];
      const emptied = plan(desired);

      expect(emptied.deleteCellIds).toEqual(['cell-3']);
      expect(emptied.createConditions.map((condition) => condition.ruleId)).toEqual(['rule-1']);
    });

    it('creates the cell of a column added to a stored row', () => {
      const desired = unchangedPayload();
      desired.columns.push({
        id: 'c-new',
        kind: CONDITION,
        fieldId: 'f-channel',
        operatorId: 'op-exists',
      });
      desired.rows[1]!.cells.push({ columnId: 'c-new' });
      const added = plan(desired);

      expect(added.createColumns).toEqual([expect.objectContaining({ id: 'c-new', sort: 2 })]);
      expect(added.createCells).toEqual([
        expect.objectContaining({ definitionRowId: 'r-2', columnId: 'c-new', value: null }),
      ]);
      expect(added.createConditions).toContainEqual(
        expect.objectContaining({
          ruleId: 'rule-2',
          fieldId: 'f-channel',
          operatorId: 'op-exists',
          value: null,
        }),
      );
    });

    it('numbers the actions by the position of their column among the action columns', () => {
      const desired = unchangedPayload();
      desired.columns = [
        { id: 'c-code', kind: CONDITION, fieldId: 'f-code', operatorId: 'op-equals' },
        { id: 'c-forward', kind: ACTION, actionTypeId: 't-forward' },
        { id: 'c-hold', kind: ACTION, actionTypeId: 't-hold' },
      ];
      desired.rows[0]!.cells = [
        { columnId: 'c-hold', parameters: { days: 7 } },
        { columnId: 'c-forward', parameters: { recipients: ['a@contoso.com'] } },
      ];
      const ordered = plan(desired);
      const rule1Actions = ordered.createActions.filter((action) => action.ruleId === 'rule-1');

      expect(rule1Actions).toEqual([
        expect.objectContaining({ actionTypeId: 't-forward', sort: 0 }),
        expect.objectContaining({ actionTypeId: 't-hold', sort: 1 }),
      ]);
    });
  });
});
