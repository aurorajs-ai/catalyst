import { AutomationRulesEngineDefinitionColumnKindEnum } from '@api/graphql.js';
import {
  automationRulesEngineToPersistedDefinition,
  automationRulesEngineToPersistedRules,
} from './automation-rules-engine-persisted-state.function.js';

/**
 * The repositories return GraphQL-shaped aggregates with nullable relations; the pure functions of
 * the decision tables read the flat persisted shape. These cases pin the mapping the save and the
 * delete both rely on.
 */
describe('automationRulesEngineToPersistedDefinition', () => {
  it('reads a definition without description as null', () => {
    const persisted = automationRulesEngineToPersistedDefinition({
      id: 'def-1',
      rowId: 7,
      entityId: 'entity-1',
      name: 'Routing',
      sort: 0,
    });

    expect(persisted.description).toBeNull();
  });

  it('maps columns, rows and cells, dropping the columns the functions never read', () => {
    const persisted = automationRulesEngineToPersistedDefinition({
      id: 'def-1',
      rowId: 7,
      entityId: 'entity-1',
      name: 'Routing',
      description: 'Routes by code',
      sort: 2,
      columns: [
        {
          id: 'c-1',
          rowId: 1,
          definitionId: 'def-1',
          kind: AutomationRulesEngineDefinitionColumnKindEnum.CONDITION,
          sort: 0,
          fieldId: 'f-1',
          operatorId: 'op-1',
          allowedValues: ['A'],
        },
      ],
      rows: [
        {
          id: 'r-1',
          rowId: 3,
          definitionId: 'def-1',
          sort: 0,
          isActive: false,
          isStopsEvaluation: true,
          cells: [{ id: 'cell-1', rowId: 4, definitionRowId: 'r-1', columnId: 'c-1', value: 'A' }],
        },
      ],
    });

    expect(persisted).toEqual({
      id: 'def-1',
      entityId: 'entity-1',
      name: 'Routing',
      description: 'Routes by code',
      sort: 2,
      columns: [
        {
          id: 'c-1',
          kind: AutomationRulesEngineDefinitionColumnKindEnum.CONDITION,
          sort: 0,
          fieldId: 'f-1',
          operatorId: 'op-1',
          actionTypeId: null,
          allowedValues: ['A'],
        },
      ],
      rows: [
        {
          id: 'r-1',
          sort: 0,
          isActive: false,
          isStopsEvaluation: true,
          cells: [{ id: 'cell-1', columnId: 'c-1', value: 'A', values: null, parameters: null }],
        },
      ],
    });
  });

  it('keeps the values list of a cell and reads an absent one as null', () => {
    const persisted = automationRulesEngineToPersistedDefinition({
      id: 'def-1',
      rowId: 1,
      entityId: 'entity-1',
      name: 'Routing',
      sort: 0,
      rows: [
        {
          id: 'r-1',
          rowId: 3,
          definitionId: 'def-1',
          sort: 0,
          isActive: true,
          isStopsEvaluation: false,
          cells: [
            { id: 'cell-1', rowId: 4, definitionRowId: 'r-1', columnId: 'c-1', values: ['A', 'B'] },
            { id: 'cell-2', rowId: 5, definitionRowId: 'r-1', columnId: 'c-2', value: 'A' },
          ],
        },
      ],
    });

    expect(persisted.rows[0]!.cells.map((cell) => cell.values)).toEqual([['A', 'B'], null]);
  });

  it('reads a definition whose relations were not loaded as empty', () => {
    const persisted = automationRulesEngineToPersistedDefinition({
      id: 'def-1',
      rowId: 1,
      entityId: 'entity-1',
      name: 'Routing',
      sort: 0,
    });

    expect(persisted.columns).toEqual([]);
    expect(persisted.rows).toEqual([]);
  });

  it('keeps the parameters of an action cell whole', () => {
    const persisted = automationRulesEngineToPersistedDefinition({
      id: 'def-1',
      rowId: 1,
      entityId: 'entity-1',
      name: 'Routing',
      sort: 0,
      rows: [
        {
          id: 'r-1',
          rowId: 1,
          definitionId: 'def-1',
          sort: 0,
          isActive: true,
          isStopsEvaluation: false,
          cells: [
            {
              id: 'cell-1',
              rowId: 1,
              definitionRowId: 'r-1',
              columnId: 'c-1',
              parameters: { days: 7 },
            },
          ],
        },
      ],
    });

    expect(persisted.rows[0]!.cells[0]).toEqual({
      id: 'cell-1',
      columnId: 'c-1',
      value: null,
      values: null,
      parameters: { days: 7 },
    });
  });
});

describe('automationRulesEngineToPersistedRules', () => {
  it('maps a rule to its identity and the ids of its conditions and actions', () => {
    expect(
      automationRulesEngineToPersistedRules([
        {
          id: 'rule-1',
          rowId: 1,
          entityId: 'entity-1',
          definitionId: 'def-1',
          definitionRowId: 'r-1',
          name: 'Routing',
          priority: 10,
          isActive: true,
          isStopsEvaluation: true,
          conditions: [{ id: 'cond-1' } as never, { id: 'cond-2' } as never],
          actions: [{ id: 'act-1' } as never],
        },
        {
          id: 'rule-2',
          rowId: 2,
          entityId: 'entity-1',
          definitionId: 'def-1',
          definitionRowId: 'r-2',
          name: 'Routing',
          priority: 20,
          isActive: false,
          isStopsEvaluation: false,
        },
      ]),
    ).toEqual([
      {
        id: 'rule-1',
        definitionRowId: 'r-1',
        name: 'Routing',
        priority: 10,
        isActive: true,
        isStopsEvaluation: true,
        conditionIds: ['cond-1', 'cond-2'],
        actionIds: ['act-1'],
      },
      {
        id: 'rule-2',
        definitionRowId: 'r-2',
        name: 'Routing',
        priority: 20,
        isActive: false,
        isStopsEvaluation: false,
        conditionIds: [],
        actionIds: [],
      },
    ]);
  });
});
