import { type WhereClause } from '@aurora';
import {
  matchedRuleNames,
  projectFacts,
  projectRules,
  restrictItemIdFilterToExactMatch,
} from './rules-engine-decision.derive';

const NIL_UUID = '00000000-0000-0000-0000-000000000000';
const ITEM_ID = '3f2b8c1e-9d4a-4e6b-8a7c-1d2e3f4a5b6c';

describe('matchedRuleNames', () => {
  it('lists the names of the matched rules in recorded order', () => {
    const rules = [
      { ruleName: 'R1', isMatched: true },
      { ruleName: 'R2', isMatched: false },
      { ruleName: 'R3', isMatched: true },
    ];

    expect(matchedRuleNames(rules)).toEqual(['R1', 'R3']);
  });

  it('is empty when no rule matched', () => {
    expect(matchedRuleNames([{ ruleName: 'R1', isMatched: false }])).toEqual([]);
  });

  it.each([undefined, null, {}, 'text', 3])('tolerates a non-array rules value (%s)', (value) => {
    expect(matchedRuleNames(value)).toEqual([]);
  });

  it('skips matched entries that carry no usable name', () => {
    expect(matchedRuleNames([{ isMatched: true }, { ruleName: 'R2', isMatched: true }])).toEqual([
      'R2',
    ]);
  });
});

describe('restrictItemIdFilterToExactMatch', () => {
  it.each([
    ['contains', { iLike: `%${ITEM_ID}%` }],
    ['startsWith', { iLike: `${ITEM_ID}%` }],
    ['endsWith', { iLike: `%${ITEM_ID}` }],
    ['equals', { eq: ITEM_ID }],
  ])('turns a %s leaf on itemId into equals on the id', (_operator, leaf) => {
    expect(restrictItemIdFilterToExactMatch({ itemId: leaf })).toEqual({ itemId: { eq: ITEM_ID } });
  });

  it('trims the value', () => {
    expect(restrictItemIdFilterToExactMatch({ itemId: { iLike: `% ${ITEM_ID} %` } })).toEqual({
      itemId: { eq: ITEM_ID },
    });
  });

  it('turns a value that is not a complete uuid into equals on the nil uuid', () => {
    expect(restrictItemIdFilterToExactMatch({ itemId: { iLike: '%3f2b8c1e%' } })).toEqual({
      itemId: { eq: NIL_UUID },
    });
  });

  it('rewrites the itemId leaf inside and/or groups and keeps the other leaves', () => {
    const where: WhereClause = {
      and: [
        { entityId: { in: ['e-1'] } },
        { or: [{ itemId: { iLike: '%abc%' } }, { rowId: { eq: 4 } }] },
      ],
    };

    expect(restrictItemIdFilterToExactMatch(where)).toEqual({
      and: [
        { entityId: { in: ['e-1'] } },
        { or: [{ itemId: { eq: NIL_UUID } }, { rowId: { eq: 4 } }] },
      ],
    });
  });

  it('leaves a where without itemId unchanged and tolerates undefined', () => {
    const where = { entityId: { in: ['e-1'] } };

    expect(restrictItemIdFilterToExactMatch(where)).toEqual(where);
    expect(restrictItemIdFilterToExactMatch(undefined)).toBeUndefined();
  });
});

describe('projectFacts', () => {
  it('lists every fact in insertion order with its value as text', () => {
    expect(projectFacts({ CODE: 'B-2', QTY: 4, ACTIVE: false })).toEqual([
      { fieldCode: 'CODE', value: 'B-2', hasValue: true },
      { fieldCode: 'QTY', value: '4', hasValue: true },
      { fieldCode: 'ACTIVE', value: 'false', hasValue: true },
    ]);
  });

  it('shows a fact stored as null as having no value', () => {
    expect(projectFacts({ CHANNEL: null })).toEqual([
      { fieldCode: 'CHANNEL', value: null, hasValue: false },
    ]);
  });

  it('shows a list value with all its elements', () => {
    expect(projectFacts({ LINES: ['A', 'B', 'C'] })).toEqual([
      { fieldCode: 'LINES', value: 'A, B, C', hasValue: true },
    ]);
  });

  it('serializes an object value and keeps an empty string as a value', () => {
    expect(projectFacts({ BOX: { w: 2 }, NOTE: '' })).toEqual([
      { fieldCode: 'BOX', value: '{"w":2}', hasValue: true },
      { fieldCode: 'NOTE', value: '', hasValue: true },
    ]);
  });

  it.each([undefined, null, [], 'text'])(
    'tolerates a facts value that is not a map (%s)',
    (facts) => {
      expect(projectFacts(facts)).toEqual([]);
    },
  );
});

describe('projectRules', () => {
  const recorded = {
    facts: { CODE: 'B-2', CHANNEL: null, LINES: ['A', 'B'] },
    stoppedAtRuleId: 'rule-2',
    rules: [
      {
        ruleId: 'rule-1',
        ruleName: 'Hold unknown codes',
        priority: 10,
        isMatched: false,
        conditions: [
          { fieldCode: 'CODE', operatorCode: 'EQUALS', value: 'A-1', outcome: 'not-held' },
        ],
        actions: [],
      },
      {
        ruleId: 'rule-2',
        ruleName: 'Stop on lines',
        priority: 20,
        isMatched: true,
        conditions: [
          { fieldCode: 'LINES', operatorCode: 'IN', values: ['A', 'Z'], outcome: 'held' },
          {
            fieldCode: 'MISSING',
            operatorCode: 'EQUALS',
            value: 'x',
            outcome: 'error',
            error: { code: 'FIELD_NOT_RESOLVED', message: 'Field "MISSING" could not be resolved' },
          },
        ],
        actions: [
          {
            actionTypeCode: 'HOLD',
            sort: 2,
            parameters: { reason: 'blocked', times: 3 },
            status: 'failed',
            error: { code: 'ACTION_FAILED', message: 'boom' },
          },
          {
            actionTypeCode: 'APPROVE',
            sort: 1,
            parameters: {},
            status: 'excluded',
            error: { code: 'ACTION_EXCLUDED', message: 'excluded by HOLD' },
          },
        ],
      },
    ],
  };

  it('lists every rule, matched or not, in recorded order', () => {
    const rules = projectRules(recorded);

    expect(rules.map((rule) => [rule.ruleName, rule.priority, rule.isMatched])).toEqual([
      ['Hold unknown codes', 10, false],
      ['Stop on lines', 20, true],
    ]);
  });

  it('marks exactly the rule the evaluation stopped at', () => {
    expect(projectRules(recorded).map((rule) => rule.isStoppedAt)).toEqual([false, true]);
  });

  it('marks no rule when the evaluation did not stop', () => {
    const rules = projectRules({ ...recorded, stoppedAtRuleId: null });

    expect(rules.some((rule) => rule.isStoppedAt)).toBe(false);
  });

  it('projects a condition that did not hold with its operand and the fact it read', () => {
    expect(projectRules(recorded)[0].conditions).toEqual([
      {
        fieldCode: 'CODE',
        operatorCode: 'EQUALS',
        operand: 'A-1',
        fact: 'B-2',
        hasFact: true,
        outcome: 'not-held',
        errorMessage: null,
      },
    ]);
  });

  it('joins the values of a list operator and renders a list fact with all its elements', () => {
    const [condition] = projectRules(recorded)[1].conditions;

    expect(condition.operand).toBe('A, Z');
    expect(condition.fact).toBe('A, B');
  });

  it('shows a failed condition with its message and its fact as not resolved', () => {
    const condition = projectRules(recorded)[1].conditions[1];

    expect(condition).toMatchObject({
      outcome: 'error',
      errorMessage: 'Field "MISSING" could not be resolved',
      fact: null,
      hasFact: false,
    });
  });

  it('tells a fact recorded as null apart from a fact that is absent', () => {
    const [rule] = projectRules({
      facts: { CHANNEL: null },
      rules: [
        {
          ruleName: 'R',
          conditions: [
            { fieldCode: 'CHANNEL', operatorCode: 'EQUALS', value: 'x', outcome: 'not-held' },
          ],
        },
      ],
    });

    expect(rule.conditions[0]).toMatchObject({ fact: null, hasFact: true });
  });

  it('keeps the actions in recorded order with parameters as name and value pairs', () => {
    const actions = projectRules(recorded)[1].actions;

    expect(actions.map((action) => action.actionTypeCode)).toEqual(['HOLD', 'APPROVE']);
    expect(actions[0]).toEqual({
      actionTypeCode: 'HOLD',
      sort: 2,
      parameters: [
        { name: 'reason', value: 'blocked' },
        { name: 'times', value: '3' },
      ],
      status: 'failed',
      errorMessage: 'boom',
    });
    expect(actions[1]).toMatchObject({
      status: 'excluded',
      parameters: [],
      errorMessage: 'excluded by HOLD',
    });
  });

  it('shows a rule without actions as having none', () => {
    expect(projectRules(recorded)[0].actions).toEqual([]);
  });

  it('tolerates missing or malformed parts', () => {
    expect(projectRules({ facts: null, rules: undefined })).toEqual([]);
    expect(projectRules({ facts: {}, rules: [{ ruleName: 'R' }, 'junk'] })).toEqual([
      {
        ruleId: null,
        ruleName: 'R',
        priority: null,
        isMatched: false,
        isStoppedAt: false,
        conditions: [],
        actions: [],
      },
    ]);
  });
});
