import { automationRulesEngineContentHash } from './automation-rules-engine-content-hash.function.js';
import type {
  AutomationRulesEngineRunAction,
  AutomationRulesEngineRunCondition,
  AutomationRulesEngineRunRule,
} from './automation-rules-engine-run.function.js';

const condition = (
  id: string,
  overrides: Partial<AutomationRulesEngineRunCondition> = {},
): AutomationRulesEngineRunCondition => ({
  id,
  rowId: 1,
  fieldCode: 'CODE',
  operatorCode: 'EQUALS',
  value: 'A-1',
  values: null,
  ...overrides,
});

const action = (
  id: string,
  overrides: Partial<AutomationRulesEngineRunAction> = {},
): AutomationRulesEngineRunAction => ({
  id,
  rowId: 1,
  actionTypeCode: 'HOLD',
  sort: 0,
  parameters: { days: 3, reason: 'x' },
  ...overrides,
});

const rule = (
  id: string,
  overrides: Partial<AutomationRulesEngineRunRule> = {},
): AutomationRulesEngineRunRule => ({
  id,
  rowId: 1,
  definitionId: 'definition-1',
  definitionRowId: `row-${id}`,
  name: `Rule ${id}`,
  priority: 10,
  isStopsEvaluation: false,
  conditions: [condition(`${id}-c1`)],
  actions: [action(`${id}-a1`)],
  ...overrides,
});

const base = () => [rule('r1'), rule('r2', { priority: 20 })];
const hash = automationRulesEngineContentHash;

describe('automationRulesEngineContentHash', () => {
  it('is 64 hexadecimal characters', () => {
    expect(hash(base())).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is stable for equal content', () => {
    expect(hash(base())).toBe(hash(base()));
  });

  it('does not change when conditions and actions arrive with new ids and row ids', () => {
    const recreated = [
      rule('r1', {
        conditions: [condition('new-c', { rowId: 99 })],
        actions: [action('new-a', { rowId: 77 })],
      }),
      rule('r2', { priority: 20 }),
    ];

    expect(hash(recreated)).toBe(hash(base()));
  });

  it('does not change with the order the rules arrive in', () => {
    expect(hash([...base()].reverse())).toBe(hash(base()));
  });

  it('does not change with the order of the conditions of a rule', () => {
    const two = [condition('a'), condition('b', { fieldCode: 'CHANNEL', value: 'EMAIL' })];

    expect(hash([rule('r1', { conditions: two })])).toBe(
      hash([rule('r1', { conditions: [...two].reverse() })]),
    );
  });

  it('does not change with the key order of the parameters', () => {
    const a = rule('r1', { actions: [action('a', { parameters: { days: 3, reason: 'x' } })] });
    const b = rule('r1', { actions: [action('a', { parameters: { reason: 'x', days: 3 } })] });

    expect(hash([a])).toBe(hash([b]));
  });

  it('does not count the rule name', () => {
    const renamed = [rule('r1', { name: 'Renamed' }), rule('r2', { priority: 20 })];

    expect(hash(renamed)).toBe(hash(base()));
  });

  it.each([
    ['an operand value', () => rule('r1', { conditions: [condition('c', { value: 'B-2' })] })],
    [
      'an operand list',
      () => rule('r1', { conditions: [condition('c', { value: null, values: ['A', 'B'] })] }),
    ],
    ['a field code', () => rule('r1', { conditions: [condition('c', { fieldCode: 'OTHER' })] })],
    [
      'an operator code',
      () => rule('r1', { conditions: [condition('c', { operatorCode: 'NOT_EQUALS' })] }),
    ],
    [
      'an action parameter',
      () => rule('r1', { actions: [action('a', { parameters: { days: 4, reason: 'x' } })] }),
    ],
    ['an action order', () => rule('r1', { actions: [action('a', { sort: 5 })] })],
    ['an action type', () => rule('r1', { actions: [action('a', { actionTypeCode: 'FORWARD' })] })],
    ['a stop flag', () => rule('r1', { isStopsEvaluation: true })],
    ['a definition row reference', () => rule('r1', { definitionRowId: 'another-row' })],
    ['a definition reference', () => rule('r1', { definitionId: 'definition-2' })],
  ])('changes when %s changes', (_label, changed) => {
    const edited = [changed(), rule('r2', { priority: 20 })];

    expect(hash(edited)).not.toBe(hash(base()));
  });

  it('does not change when every active priority is renumbered by the same shift', () => {
    const shifted = [rule('r1', { priority: 20 }), rule('r2', { priority: 30 })];

    expect(hash(shifted)).toBe(hash(base()));
  });

  it('changes when two rules swap their evaluation order', () => {
    const swapped = [rule('r1', { priority: 20 }), rule('r2', { priority: 10 })];

    expect(hash(swapped)).not.toBe(hash(base()));
  });

  it('changes when two actions swap their order', () => {
    const first = rule('r1', {
      actions: [
        action('a', { actionTypeCode: 'HOLD', sort: 0 }),
        action('b', { actionTypeCode: 'FORWARD', sort: 1 }),
      ],
    });
    const swapped = rule('r1', {
      actions: [
        action('a', { actionTypeCode: 'HOLD', sort: 1 }),
        action('b', { actionTypeCode: 'FORWARD', sort: 0 }),
      ],
    });

    expect(hash([first])).not.toBe(hash([swapped]));
  });

  it('hashes an empty rule list', () => {
    expect(hash([])).toMatch(/^[0-9a-f]{64}$/);
  });
});
