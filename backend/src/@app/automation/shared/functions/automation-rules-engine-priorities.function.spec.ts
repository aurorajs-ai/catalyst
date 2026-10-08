import {
  automationRulesEnginePriorities,
  automationRulesEnginePriorityDeltas,
} from './automation-rules-engine-priorities.function.js';

/**
 * Two-level priority of the generated rules (specs/rules-engine-decision-tables: "Priority is
 * derived in two levels"): definition position first, row position second, in steps of 10.
 */
describe('automationRulesEnginePriorities', () => {
  const definition = (
    sort: number,
    rowIds: string[],
    entityId = 'entity-a',
  ): Parameters<typeof automationRulesEnginePriorities>[1][number] => ({
    entityId,
    sort,
    rows: rowIds.map((rowId, index) => ({ id: rowId, sort: index, isActive: true })),
  });

  it('numbers every row of the first definition before any row of the second, in steps of 10', () => {
    const priorities = automationRulesEnginePriorities('entity-a', [
      definition(0, ['d1r1', 'd1r2']),
      definition(1, ['d2r1']),
    ]);

    expect(Object.fromEntries(priorities)).toEqual({ d1r1: 10, d1r2: 20, d2r1: 30 });
  });

  it('orders by the sort of definitions and rows, not by the order of the input', () => {
    const priorities = automationRulesEnginePriorities('entity-a', [
      definition(1, ['d2r1']),
      {
        entityId: 'entity-a',
        sort: 0,
        rows: [
          { id: 'd1r2', sort: 1, isActive: true },
          { id: 'd1r1', sort: 0, isActive: true },
        ],
      },
    ]);

    expect(Object.fromEntries(priorities)).toEqual({ d1r1: 10, d1r2: 20, d2r1: 30 });
  });

  it('numbers inactive rows too, so reactivating one does not shift the others', () => {
    const priorities = automationRulesEnginePriorities('entity-a', [
      {
        entityId: 'entity-a',
        sort: 0,
        rows: [
          { id: 'r1', sort: 0, isActive: true },
          { id: 'r2', sort: 1, isActive: false },
          { id: 'r3', sort: 2, isActive: true },
        ],
      },
    ]);

    expect(Object.fromEntries(priorities)).toEqual({ r1: 10, r2: 20, r3: 30 });
  });

  it('ignores the definitions of other entities', () => {
    const priorities = automationRulesEnginePriorities('entity-a', [
      definition(0, ['a1r1']),
      definition(0, ['b1r1', 'b1r2'], 'entity-b'),
      definition(1, ['a2r1']),
    ]);

    expect(Object.fromEntries(priorities)).toEqual({ a1r1: 10, a2r1: 20 });
  });

  it('gives an entity without definitions no priorities', () => {
    expect(automationRulesEnginePriorities('entity-a', []).size).toBe(0);
  });
});

describe('automationRulesEnginePriorityDeltas', () => {
  it('returns only the rules whose stored priority differs from the derived one', () => {
    const priorities = new Map([
      ['r1', 10],
      ['r2', 20],
      ['r3', 30],
    ]);

    const deltas = automationRulesEnginePriorityDeltas(
      [
        { id: 'rule-1', definitionRowId: 'r1', priority: 10 },
        { id: 'rule-2', definitionRowId: 'r2', priority: 30 },
        { id: 'rule-3', definitionRowId: 'r3', priority: 20 },
      ],
      priorities,
    );

    expect(deltas).toEqual([
      { id: 'rule-2', priority: 20 },
      { id: 'rule-3', priority: 30 },
    ]);
  });

  it('leaves alone a rule whose row has no derived priority', () => {
    const deltas = automationRulesEnginePriorityDeltas(
      [{ id: 'rule-x', definitionRowId: 'unknown-row', priority: 70 }],
      new Map([['r1', 10]]),
    );

    expect(deltas).toEqual([]);
  });
});
