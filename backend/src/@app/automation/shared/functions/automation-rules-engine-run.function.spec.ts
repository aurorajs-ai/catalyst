import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type {
  AutomationRulesEngineActionContext,
  AutomationRulesEngineEvaluationResult,
} from '@bridges/automation/rules-engine/index.js';
import {
  automationRulesEngineEquals,
  automationRulesEngineExists,
  automationRulesEngineIn,
  automationRulesEngineNotEquals,
  automationRulesEngineNotExists,
  automationRulesEngineNotIn,
} from './automation-rules-engine-operators.function.js';
import {
  automationRulesEngineRun,
  type AutomationRulesEngineRunAction,
  type AutomationRulesEngineRunCondition,
  type AutomationRulesEngineRunRule,
} from './automation-rules-engine-run.function.js';

type Item = { id: string };
type Handler = (
  context: AutomationRulesEngineActionContext<Item>,
) => Promise<Record<string, unknown> | void>;

const item: Item = { id: 'item-1' };
const runOptions = { marker: 'RUN_OPTIONS' } as RepositoryOptions;

const OPERATORS = {
  EXISTS: { evaluate: (fact: unknown) => automationRulesEngineExists(fact) },
  NOT_EXISTS: { evaluate: (fact: unknown) => automationRulesEngineNotExists(fact) },
  EQUALS: { evaluate: automationRulesEngineEquals },
  NOT_EQUALS: { evaluate: automationRulesEngineNotEquals },
  IN: { evaluate: automationRulesEngineIn },
  NOT_IN: { evaluate: automationRulesEngineNotIn },
};

let rowSequence = 0;
const condition = (
  fieldCode: string,
  operatorCode: string,
  value: string | null = null,
  rowId = ++rowSequence,
): AutomationRulesEngineRunCondition => ({
  id: `condition-${rowId}`,
  rowId,
  fieldCode,
  operatorCode,
  value,
  values: null,
});

const listCondition = (
  fieldCode: string,
  operatorCode: string,
  values: readonly string[] | null,
  rowId = ++rowSequence,
): AutomationRulesEngineRunCondition => ({
  ...condition(fieldCode, operatorCode, null, rowId),
  values,
});

const action = (
  actionTypeCode: string,
  sort = 0,
  rowId = ++rowSequence,
  parameters: Record<string, unknown> = {},
): AutomationRulesEngineRunAction => ({
  id: `action-${rowId}`,
  rowId,
  actionTypeCode,
  sort,
  parameters,
});

const rule = (
  name: string,
  priority: number,
  conditions: AutomationRulesEngineRunCondition[],
  actions: AutomationRulesEngineRunAction[] = [],
  rowId = ++rowSequence,
): AutomationRulesEngineRunRule => ({
  id: `rule-${rowId}`,
  rowId,
  name,
  priority,
  conditions,
  actions,
  isStopsEvaluation: false,
});

/** The rule flagged to end the evaluation once it matches. */
const stopping = (flagged: AutomationRulesEngineRunRule): AutomationRulesEngineRunRule => ({
  ...flagged,
  isStopsEvaluation: true,
});

/**
 * A tiny persisted "database" and a savepoint runner that restores it when the callback throws,
 * the way a real savepoint would. Resolvers read it, actions write it, so a test can observe what a
 * later fact resolution sees.
 */
function harness(initial: Record<string, unknown> = {}) {
  const store: Record<string, unknown> = { ...initial };
  const log: string[] = [];
  const resolverCalls: Record<string, number> = {};
  const resolvers: Record<string, (options: RepositoryOptions) => unknown> = {};
  const handlers: Record<string, Handler> = {};
  const savepoints: RepositoryOptions[] = [];

  const lineFields = new Set<string>();

  const field = (code: string, read?: (options: RepositoryOptions) => unknown, isLine = false) => {
    resolvers[code] = read ?? (() => store[code]);

    if (isLine) {
      lineFields.add(code);
    }
  };

  const run = (
    rules: AutomationRulesEngineRunRule[],
  ): Promise<AutomationRulesEngineEvaluationResult> =>
    automationRulesEngineRun<Item>({
      entityType: 'Thing',
      item,
      rules,
      options: runOptions,
      findField: (code) =>
        code in resolvers
          ? {
              isLine: lineFields.has(code),
              resolve: (_item, options) => {
                resolverCalls[code] = (resolverCalls[code] ?? 0) + 1;
                log.push(`resolve:${code}`);
                return resolvers[code](options);
              },
            }
          : undefined,
      findOperator: (code) => OPERATORS[code as keyof typeof OPERATORS],
      findAction: (code) => (code in handlers ? { execute: handlers[code] } : undefined),
      runInSavepoint: async (callback) => {
        const snapshot = { ...store };
        const savepoint = { marker: `SAVEPOINT_${savepoints.length + 1}` } as RepositoryOptions;
        savepoints.push(savepoint);

        try {
          return await callback(savepoint);
        } catch (error) {
          Object.keys(store).forEach((key) => delete store[key]);
          Object.assign(store, snapshot);
          throw error;
        }
      },
    });

  return { store, log, resolverCalls, handlers, savepoints, field, run };
}

describe('automationRulesEngineRun', () => {
  beforeEach(() => {
    rowSequence = 0;
  });

  describe('order', () => {
    it('processes rules by ascending priority and, on a tie, by ascending rowId, whatever the input order', async () => {
      const h = harness();
      const rules = [
        rule('P20', 20, [], [], 1),
        rule('P10-second', 10, [], [], 3),
        rule('P10-first', 10, [], [], 2),
        rule('P5', 5, [], [], 9),
      ];

      const result = await h.run(rules);

      expect(result.rules.map((r) => r.ruleName)).toEqual(['P5', 'P10-first', 'P10-second', 'P20']);
    });

    it('runs the actions of a rule by ascending sort and, on a tie, by ascending rowId', async () => {
      const h = harness();
      h.handlers.A = vi.fn(async () => {});
      h.handlers.B = vi.fn(async () => {});
      h.handlers.C = vi.fn(async () => {});
      h.handlers.D = vi.fn(async () => {});

      const result = await h.run([
        rule(
          'R',
          1,
          [],
          [action('D', 2, 11), action('B', 1, 14), action('C', 1, 12), action('A', 0, 13)],
        ),
      ]);

      expect(result.rules[0].actions.map((a) => a.actionTypeCode)).toEqual(['A', 'C', 'B', 'D']);
    });

    it('processes one rule at a time: the next rule is evaluated after the actions of the previous one', async () => {
      const h = harness({ CODE: 'A-1' });
      h.field('CODE');
      h.handlers.NOTIFY = async () => {
        h.log.push('action:NOTIFY');
      };

      await h.run([
        rule('first', 1, [condition('CODE', 'EQUALS', 'A-1')], [action('NOTIFY')]),
        rule('second', 2, [condition('CODE', 'EQUALS', 'A-1')], [action('NOTIFY')]),
      ]);

      expect(h.log).toEqual(['resolve:CODE', 'action:NOTIFY', 'resolve:CODE', 'action:NOTIFY']);
    });
  });

  describe('conditions', () => {
    it('evaluates and reports every condition of a rule, with no short-circuit', async () => {
      const h = harness({ CODE: 'A-1', CHANNEL: '1' });
      h.field('CODE');
      h.field('CHANNEL');

      const result = await h.run([
        rule('R', 1, [
          condition('CODE', 'EQUALS', 'ZZZ', 1),
          condition('CHANNEL', 'EQUALS', '1', 2),
          condition('CHANNEL', 'EQUALS', '9', 3),
        ]),
      ]);

      expect(result.rules[0].isMatched).toBe(false);
      expect(result.rules[0].conditions.map((c) => c.outcome)).toEqual([
        'not-held',
        'held',
        'not-held',
      ]);
      expect(h.resolverCalls).toEqual({ CODE: 1, CHANNEL: 1 });
    });

    it('matches a rule that has no conditions', async () => {
      const h = harness();
      h.handlers.NOTIFY = vi.fn(async () => {});

      const result = await h.run([rule('any', 1, [], [action('NOTIFY')])]);

      expect(result.rules[0].isMatched).toBe(true);
      expect(h.handlers.NOTIFY).toHaveBeenCalledTimes(1);
    });

    it('reports the resolved fact, the operator, the value and the outcome of each condition', async () => {
      const h = harness({ CODE: 'A-1' });
      h.field('CODE');

      const result = await h.run([rule('R', 1, [condition('CODE', 'NOT_EQUALS', 'A-1', 4)])]);

      expect(result.rules[0].conditions).toEqual([
        {
          conditionId: 'condition-4',
          fieldCode: 'CODE',
          operatorCode: 'NOT_EQUALS',
          value: 'A-1',
          values: null,
          fact: 'A-1',
          outcome: 'not-held',
        },
      ]);
    });

    it('passes the item and the RUN options (not an action savepoint) to the resolver', async () => {
      const h = harness();
      const seen: unknown[] = [];
      h.field('CODE', (options) => {
        seen.push(options);
        return 'A-1';
      });

      await h.run([rule('R', 1, [condition('CODE', 'EXISTS')])]);

      expect(seen).toEqual([runOptions]);
    });
  });

  describe('line fields', () => {
    const outcomeOf = async (
      operatorCode: string,
      operand: { value?: string; values?: readonly string[] },
      positions: unknown,
    ) => {
      const h = harness();
      h.field('LINE', () => positions, true);

      const result = await h.run([
        rule('R', 1, [
          operand.values
            ? listCondition('LINE', operatorCode, operand.values)
            : condition('LINE', operatorCode, operand.value ?? null),
        ]),
      ]);

      return result.rules[0].conditions[0].outcome;
    };

    it.each([
      ['EXISTS', {}, [], 'not-held'],
      ['EXISTS', {}, ['', 'x'], 'held'],
      ['NOT_EXISTS', {}, [], 'not-held'],
      ['NOT_EXISTS', {}, ['x', ''], 'held'],
      ['NOT_EXISTS', {}, ['x', null], 'held'],
      ['NOT_EXISTS', {}, ['x', 'y'], 'not-held'],
      ['EQUALS', { value: 'A' }, [], 'not-held'],
      ['EQUALS', { value: 'A' }, ['B', 'A'], 'held'],
      ['EQUALS', { value: 'A' }, ['B', 'C'], 'not-held'],
      ['NOT_EQUALS', { value: 'A' }, [], 'not-held'],
      ['NOT_EQUALS', { value: 'A' }, ['A', 'B'], 'held'],
      ['NOT_EQUALS', { value: 'A' }, ['A', 'A'], 'not-held'],
      ['IN', { values: ['A', 'C'] }, [], 'not-held'],
      ['IN', { values: ['A', 'C'] }, ['B', 'C'], 'held'],
      ['IN', { values: ['A', 'C'] }, ['B', 'D'], 'not-held'],
      ['NOT_IN', { values: ['A'] }, [], 'not-held'],
      ['NOT_IN', { values: ['A'] }, ['A', 'B'], 'held'],
      ['NOT_IN', { values: ['A'] }, ['A', null], 'held'],
      ['NOT_IN', { values: ['A'] }, ['A', 'A'], 'not-held'],
    ] as const)(
      '%s %j over positions %j is %s (no positions never holds, one position is enough)',
      async (operatorCode, operand, positions, expected) => {
        expect(await outcomeOf(operatorCode, operand, positions)).toBe(expected);
      },
    );

    it('lets two conditions on the same field hold on different positions (no correlation)', async () => {
      const h = harness();
      h.field('SKU', () => ['A', 'B'], true);
      h.field('QUANTITY', () => ['5', '1'], true);

      const result = await h.run([
        rule('R', 1, [
          condition('SKU', 'EQUALS', 'A', 1),
          condition('QUANTITY', 'EQUALS', '1', 2),
          condition('SKU', 'EQUALS', 'B', 3),
        ]),
      ]);

      expect(result.rules[0].isMatched).toBe(true);
    });

    it('keeps the scalar result when an undeclared field returns an array', async () => {
      const h = harness();
      h.field('TAGS', () => ['A']);

      const result = await h.run([
        rule('R', 1, [
          condition('TAGS', 'EQUALS', 'A', 1),
          condition('TAGS', 'NOT_EQUALS', 'A', 2),
        ]),
      ]);

      expect(result.rules[0].conditions.map((c) => c.outcome)).toEqual(['not-held', 'held']);
    });

    it.each([[null], [undefined], ['A'], [{}]])(
      'is an error, naming field and entity, when the resolver returns %j instead of a list',
      async (fact) => {
        const h = harness();
        h.field('LINE', () => fact, true);

        const result = await h.run([rule('R', 1, [condition('LINE', 'NOT_EQUALS', 'A')])]);
        const [outcome] = result.rules[0].conditions;

        expect(result.rules[0].isMatched).toBe(false);
        expect(outcome.outcome).toBe('error');
        expect(outcome.error?.code).toBe('LINE_FACT_NOT_A_LIST');
        expect(outcome.error?.message).toContain('LINE');
        expect(outcome.error?.message).toContain('Thing');
      },
    );

    it('reports the values and the list of positions in the condition result', async () => {
      const h = harness();
      h.field('SKU', () => ['A', 'B'], true);

      const result = await h.run([rule('R', 1, [listCondition('SKU', 'IN', ['B', 'Z'], 7)])]);

      expect(result.rules[0].conditions).toEqual([
        {
          conditionId: 'condition-7',
          fieldCode: 'SKU',
          operatorCode: 'IN',
          value: null,
          values: ['B', 'Z'],
          fact: ['A', 'B'],
          outcome: 'held',
        },
      ]);
    });

    it('hands the operator the whole operand, not a single value', async () => {
      const h = harness();
      h.field('SKU', () => ['A'], true);
      const evaluate = vi.fn(() => true);
      const operators = { SPY: { evaluate } };

      await automationRulesEngineRun<Item>({
        entityType: 'Thing',
        item,
        rules: [rule('R', 1, [{ ...listCondition('SKU', 'SPY', ['A', 'B']), value: null }])],
        options: runOptions,
        findField: () => ({ isLine: true, resolve: () => ['A'] }),
        findOperator: (code) => operators[code as keyof typeof operators],
        findAction: () => undefined,
        runInSavepoint: (callback) => callback(runOptions),
      });

      expect(evaluate).toHaveBeenCalledWith('A', { value: null, values: ['A', 'B'] });
    });
  });

  describe('facts memo (almanac)', () => {
    it('resolves a shared field once while no rule acts', async () => {
      const h = harness({ CODE: 'A-1' });
      h.field('CODE');

      await h.run([
        rule('R1', 1, [condition('CODE', 'EQUALS', 'x'), condition('CODE', 'EXISTS')]),
        rule('R2', 2, [condition('CODE', 'EQUALS', 'y')]),
      ]);

      expect(h.resolverCalls.CODE).toBe(1);
    });

    it('clears the memo after a rule that ran an action, so a later rule matches on the changed value', async () => {
      const h = harness({ STATE: 'RECEIVED' });
      h.field('STATE');
      h.handlers.MOVE = async () => {
        h.store.STATE = 'READY';
      };
      h.handlers.NOTIFY = vi.fn(async () => {});

      const result = await h.run([
        rule('A', 1, [condition('STATE', 'EQUALS', 'RECEIVED')], [action('MOVE')]),
        rule('B', 2, [condition('STATE', 'EQUALS', 'READY')], [action('NOTIFY')]),
      ]);

      expect(result.rules.map((r) => r.isMatched)).toEqual([true, true]);
      expect(result.rules[1].conditions[0].fact).toBe('READY');
      expect(h.resolverCalls.STATE).toBe(2);
      expect(h.handlers.NOTIFY).toHaveBeenCalledTimes(1);
    });

    it('clears the memo after a rule whose action FAILED, and the fresh read sees the rolled-back state', async () => {
      const h = harness({ STATE: 'RECEIVED' });
      h.field('STATE');
      h.handlers.WRITE_THEN_THROW = async () => {
        h.store.STATE = 'READY';
        throw new Error('boom');
      };

      const result = await h.run([
        rule('A', 1, [condition('STATE', 'EQUALS', 'RECEIVED')], [action('WRITE_THEN_THROW')]),
        rule('B', 2, [condition('STATE', 'EQUALS', 'READY')]),
        rule('C', 3, [condition('STATE', 'EQUALS', 'RECEIVED')]),
      ]);

      expect(result.rules[0].actions[0].status).toBe('failed');
      expect(result.rules[1].conditions[0].fact).toBe('RECEIVED');
      expect(result.rules[1].isMatched).toBe(false);
      expect(result.rules[2].isMatched).toBe(true);
      // Re-resolved once after A acted (B) and then memoised again for C.
      expect(h.resolverCalls.STATE).toBe(2);
    });

    it('does not clear the memo for a rule that ran no action', async () => {
      const h = harness({ STATE: 'RECEIVED' });
      h.field('STATE');
      h.handlers.NOTIFY = vi.fn(async () => {});

      await h.run([
        rule('A', 1, [condition('STATE', 'EQUALS', 'NOPE')], [action('NOTIFY')]),
        rule('B', 2, [condition('STATE', 'EQUALS', 'RECEIVED')]),
      ]);

      expect(h.handlers.NOTIFY).not.toHaveBeenCalled();
      expect(h.resolverCalls.STATE).toBe(1);
    });

    it('does not re-evaluate an earlier rule when a later action changes its facts', async () => {
      const h = harness({ STATE: 'RECEIVED' });
      h.field('STATE');
      h.handlers.MOVE = async () => {
        h.store.STATE = 'READY';
      };
      h.handlers.NOTIFY = vi.fn(async () => {});

      const result = await h.run([
        rule('B', 1, [condition('STATE', 'EQUALS', 'READY')], [action('NOTIFY')]),
        rule('A', 2, [condition('STATE', 'EQUALS', 'RECEIVED')], [action('MOVE')]),
      ]);

      expect(result.rules.map((r) => [r.ruleName, r.isMatched])).toEqual([
        ['B', false],
        ['A', true],
      ]);
      expect(h.handlers.NOTIFY).not.toHaveBeenCalled();
    });

    it('does not clear the memo for a rule whose only action type is not registered (nothing ran)', async () => {
      const h = harness({ STATE: 'RECEIVED' });
      h.field('STATE');

      await h.run([
        rule('A', 1, [condition('STATE', 'EXISTS')], [action('GONE')]),
        rule('B', 2, [condition('STATE', 'EXISTS')]),
      ]);

      expect(h.resolverCalls.STATE).toBe(1);
    });

    it('marks every condition that reads a throwing resolver as an error, memoises the failure and leaves other rules alone', async () => {
      const h = harness({ CODE: 'A-1' });
      h.field('BROKEN', () => {
        throw new Error('resolver down');
      });
      h.field('CODE');
      h.handlers.NOTIFY = vi.fn(async () => {});

      const result = await h.run([
        rule(
          'uses broken',
          1,
          [condition('BROKEN', 'EXISTS'), condition('BROKEN', 'NOT_EXISTS')],
          [action('NOTIFY')],
        ),
        rule('healthy', 2, [condition('CODE', 'EQUALS', 'A-1')], [action('NOTIFY')]),
      ]);

      expect(result.rules[0].isMatched).toBe(false);
      expect(result.rules[0].conditions.map((c) => [c.outcome, c.error?.code])).toEqual([
        ['error', 'FACT_RESOLUTION_FAILED'],
        ['error', 'FACT_RESOLUTION_FAILED'],
      ]);
      expect(result.rules[0].conditions[0].error?.message).toContain('resolver down');
      expect(h.resolverCalls.BROKEN).toBe(1);
      expect(result.rules[1].isMatched).toBe(true);
      expect(h.handlers.NOTIFY).toHaveBeenCalledTimes(1);
    });
  });

  describe('actions', () => {
    it('runs every action in its own savepoint and hands that savepoint to the handler as options', async () => {
      const h = harness();
      const seen: RepositoryOptions[] = [];
      h.handlers.A = async (context) => {
        seen.push(context.options);
      };
      h.handlers.B = async (context) => {
        seen.push(context.options);
      };

      await h.run([rule('R', 1, [], [action('A', 1), action('B', 2)])]);

      expect(h.savepoints).toHaveLength(2);
      expect(seen).toEqual(h.savepoints);
      expect(seen[0]).not.toBe(seen[1]);
    });

    it('gives the handler exactly the entity, the item, the parameters, the options and the run memo', async () => {
      const h = harness({ CODE: 'A-1' });
      h.field('CODE');
      let received: AutomationRulesEngineActionContext<Item> | undefined;
      let fact: unknown;
      h.handlers.NOTIFY = async (context) => {
        received = context;
        fact = await context.facts.get('CODE');
      };

      await h.run([
        rule('R', 1, [condition('CODE', 'EXISTS')], [action('NOTIFY', 0, 5, { days: 3 })]),
      ]);

      expect(received).toMatchObject({
        entityType: 'Thing',
        item,
        parameters: { days: 3 },
      });
      expect(Object.keys(received!).sort()).toEqual([
        'entityType',
        'facts',
        'item',
        'options',
        'parameters',
      ]);
      expect(fact).toBe('A-1');
      // The condition and the action read the same memoised fact.
      expect(h.resolverCalls.CODE).toBe(1);
    });

    it('reports a failing action as failed with its message and still runs the next ones, keeping earlier effects', async () => {
      const h = harness({ log: [] });
      h.handlers.A = async () => {
        h.store.a = 'written';
        return { done: 'A' };
      };
      h.handlers.B = async () => {
        h.store.b = 'written';
        throw new Error('B exploded');
      };
      h.handlers.C = async () => {
        h.store.c = 'written';
      };

      const result = await h.run([
        rule('R', 1, [], [action('A', 1), action('B', 2), action('C', 3)]),
        rule('later', 2, [], [action('C', 1)]),
      ]);

      expect(result.rules[0].actions.map((a) => [a.actionTypeCode, a.status])).toEqual([
        ['A', 'succeeded'],
        ['B', 'failed'],
        ['C', 'succeeded'],
      ]);
      expect(result.rules[0].actions[1].error).toEqual({
        code: 'ACTION_FAILED',
        message: 'B exploded',
      });
      expect(result.rules[1].actions[0].status).toBe('succeeded');
      expect(h.store).toMatchObject({ a: 'written', c: 'written' });
      expect(h.store.b).toBeUndefined();
    });

    it('carries an output object back and omits the output when the handler returns nothing', async () => {
      const h = harness();
      h.handlers.WITH_OUTPUT = async () => ({ emails: ['a@x.com'] });
      h.handlers.NO_OUTPUT = async () => {};

      const result = await h.run([
        rule('R', 1, [], [action('WITH_OUTPUT', 1), action('NO_OUTPUT', 2)]),
      ]);

      expect(result.rules[0].actions[0].output).toEqual({ emails: ['a@x.com'] });
      expect('output' in result.rules[0].actions[1]).toBe(false);
    });

    it('does not run any action of a rule that did not match, and reports it with no actions', async () => {
      const h = harness({ CODE: 'A-1' });
      h.field('CODE');
      h.handlers.NOTIFY = vi.fn(async () => {});

      const result = await h.run([
        rule('R', 1, [condition('CODE', 'EQUALS', 'x')], [action('NOTIFY')]),
      ]);

      expect(result.rules[0].actions).toEqual([]);
      expect(h.handlers.NOTIFY).not.toHaveBeenCalled();
    });

    it('describes each executed action with its id, type code, sort and parameters', async () => {
      const h = harness();
      h.handlers.NOTIFY = async () => ({ ok: true });

      const result = await h.run([rule('R', 7, [], [action('NOTIFY', 3, 21, { k: 'v' })], 20)]);

      expect(result).toEqual({
        entityType: 'Thing',
        itemId: 'item-1',
        stoppedAtRuleId: null,
        rules: [
          {
            ruleId: 'rule-20',
            ruleName: 'R',
            priority: 7,
            isMatched: true,
            conditions: [],
            actions: [
              {
                actionId: 'action-21',
                actionTypeCode: 'NOTIFY',
                sort: 3,
                parameters: { k: 'v' },
                status: 'succeeded',
                output: { ok: true },
              },
            ],
          },
        ],
      });
    });
  });

  describe('stop (isStopsEvaluation)', () => {
    it('ends the evaluation after a matched flagged rule: later rules are neither evaluated nor reported', async () => {
      const h = harness({ STATE: 'RECEIVED', LATE: 'x' });
      h.field('STATE');
      h.field('LATE');
      h.handlers.NOTIFY = vi.fn(async () => {});
      h.handlers.LATE_ACTION = vi.fn(async () => {});

      const result = await h.run([
        // Input order is shuffled on purpose: the stop cuts by priority, not by position.
        rule('late', 3, [condition('LATE', 'EQUALS', 'x')], [action('LATE_ACTION')], 3),
        stopping(
          rule('stopper', 2, [condition('STATE', 'EQUALS', 'RECEIVED')], [action('NOTIFY')], 2),
        ),
        rule('early', 1, [condition('STATE', 'EQUALS', 'RECEIVED')], [action('NOTIFY')], 1),
      ]);

      expect(result.rules.map((r) => r.ruleName)).toEqual(['early', 'stopper']);
      expect(result.rules[1].actions.map((a) => a.status)).toEqual(['succeeded']);
      expect(h.handlers.NOTIFY).toHaveBeenCalledTimes(2);
      expect(h.handlers.LATE_ACTION).not.toHaveBeenCalled();
      expect(h.resolverCalls.LATE).toBeUndefined();
      expect(result.stoppedAtRuleId).toBe('rule-2');
    });

    it('does not stop at a flagged rule that does not match', async () => {
      const h = harness({ STATE: 'RECEIVED' });
      h.field('STATE');
      h.handlers.NOTIFY = vi.fn(async () => {});

      const result = await h.run([
        stopping(rule('stopper', 1, [condition('STATE', 'EQUALS', 'NOPE')], [action('NOTIFY')])),
        rule('next', 2, [condition('STATE', 'EQUALS', 'RECEIVED')], [action('NOTIFY')]),
      ]);

      expect(result.rules.map((r) => [r.ruleName, r.isMatched])).toEqual([
        ['stopper', false],
        ['next', true],
      ]);
      expect(h.handlers.NOTIFY).toHaveBeenCalledTimes(1);
      expect(result.stoppedAtRuleId).toBeNull();
    });

    it('does not stop at a flagged rule with a condition in error', async () => {
      const h = harness({ STATE: 'RECEIVED' });
      h.field('STATE');

      const result = await h.run([
        stopping(rule('stopper', 1, [condition('MISSING', 'EQUALS', 'x')])),
        rule('next', 2, [condition('STATE', 'EQUALS', 'RECEIVED')]),
      ]);

      expect(result.rules[0].conditions[0].outcome).toBe('error');
      expect(result.rules.map((r) => r.ruleName)).toEqual(['stopper', 'next']);
      expect(result.stoppedAtRuleId).toBeNull();
    });

    it('stops at a matched flagged rule whose action fails, reporting the failure rolled back through its savepoint', async () => {
      const h = harness({ STATE: 'RECEIVED' });
      h.field('STATE');
      h.handlers.WRITE_THEN_THROW = async () => {
        h.store.STATE = 'READY';
        throw new Error('boom');
      };
      h.handlers.NOTIFY = vi.fn(async () => {});

      const result = await h.run([
        stopping(
          rule(
            'stopper',
            1,
            [condition('STATE', 'EQUALS', 'RECEIVED')],
            [action('WRITE_THEN_THROW')],
          ),
        ),
        rule('next', 2, [], [action('NOTIFY')]),
      ]);

      expect(result.rules.map((r) => r.ruleName)).toEqual(['stopper']);
      expect(result.rules[0].actions[0]).toMatchObject({
        status: 'failed',
        error: { code: 'ACTION_FAILED', message: 'boom' },
      });
      expect(h.store.STATE).toBe('RECEIVED');
      expect(h.handlers.NOTIFY).not.toHaveBeenCalled();
      expect(result.stoppedAtRuleId).toBe(result.rules[0].ruleId);
    });

    it('stops at a matched flagged rule that has no actions', async () => {
      const h = harness();
      h.handlers.NOTIFY = vi.fn(async () => {});

      const result = await h.run([
        stopping(rule('stopper', 1, [])),
        rule('next', 2, [], [action('NOTIFY')]),
      ]);

      expect(result.rules.map((r) => r.ruleName)).toEqual(['stopper']);
      expect(h.handlers.NOTIFY).not.toHaveBeenCalled();
      expect(result.stoppedAtRuleId).toBe('rule-1');
    });

    it('reports stoppedAtRuleId as null when no rule is flagged', async () => {
      const h = harness();

      const result = await h.run([rule('a', 1, []), rule('b', 2, [])]);

      expect(result.rules).toHaveLength(2);
      expect(result.stoppedAtRuleId).toBeNull();
    });

    it('yields the unchanged result for a fixed scenario when no rule is flagged (compatibility)', async () => {
      const h = harness({ STATE: 'RECEIVED' });
      h.field('STATE');
      h.handlers.FAIL = async () => {
        h.store.STATE = 'BROKEN';
        throw new Error('boom');
      };
      h.handlers.MOVE = async () => {
        h.store.STATE = 'READY';
      };
      h.handlers.NOTIFY = async () => ({ sent: true });

      const result = await h.run([
        rule('late', 5, [condition('STATE', 'EQUALS', 'READY', 1)], [action('NOTIFY', 0, 20)], 1),
        rule('tie-b', 2, [condition('STATE', 'EQUALS', 'RECEIVED', 2)], [action('MOVE', 0, 21)], 3),
        rule('tie-a', 2, [condition('STATE', 'EQUALS', 'RECEIVED', 3)], [action('FAIL', 0, 22)], 2),
        rule('first', 1, [condition('STATE', 'NOT_EQUALS', 'RECEIVED', 4)], [], 4),
      ]);

      const held = (id: number, value: string, fact: string, outcome: 'held' | 'not-held') => ({
        conditionId: `condition-${id}`,
        fieldCode: 'STATE',
        operatorCode: id === 4 ? 'NOT_EQUALS' : 'EQUALS',
        value,
        values: null,
        fact,
        outcome,
      });

      expect(result).toEqual({
        entityType: 'Thing',
        itemId: 'item-1',
        stoppedAtRuleId: null,
        rules: [
          {
            ruleId: 'rule-4',
            ruleName: 'first',
            priority: 1,
            isMatched: false,
            conditions: [held(4, 'RECEIVED', 'RECEIVED', 'not-held')],
            actions: [],
          },
          {
            ruleId: 'rule-2',
            ruleName: 'tie-a',
            priority: 2,
            isMatched: true,
            conditions: [held(3, 'RECEIVED', 'RECEIVED', 'held')],
            actions: [
              {
                actionId: 'action-22',
                actionTypeCode: 'FAIL',
                sort: 0,
                parameters: {},
                status: 'failed',
                error: { code: 'ACTION_FAILED', message: 'boom' },
              },
            ],
          },
          {
            ruleId: 'rule-3',
            ruleName: 'tie-b',
            priority: 2,
            isMatched: true,
            conditions: [held(2, 'RECEIVED', 'RECEIVED', 'held')],
            actions: [
              {
                actionId: 'action-21',
                actionTypeCode: 'MOVE',
                sort: 0,
                parameters: {},
                status: 'succeeded',
              },
            ],
          },
          {
            ruleId: 'rule-1',
            ruleName: 'late',
            priority: 5,
            isMatched: true,
            conditions: [held(1, 'READY', 'READY', 'held')],
            actions: [
              {
                actionId: 'action-20',
                actionTypeCode: 'NOTIFY',
                sort: 0,
                parameters: {},
                status: 'succeeded',
                output: { sent: true },
              },
            ],
          },
        ],
      });
    });
  });

  describe('unregistered codes', () => {
    it('reports an unregistered field, names it, and does not match the rule', async () => {
      const h = harness();
      h.handlers.NOTIFY = vi.fn(async () => {});

      const result = await h.run([
        rule('R', 1, [condition('LEGACY', 'EXISTS')], [action('NOTIFY')]),
      ]);

      expect(result.rules[0].isMatched).toBe(false);
      expect(result.rules[0].conditions[0].outcome).toBe('error');
      expect(result.rules[0].conditions[0].error?.code).toBe('FIELD_NOT_REGISTERED');
      expect(result.rules[0].conditions[0].error?.message).toContain('LEGACY');
      expect(h.handlers.NOTIFY).not.toHaveBeenCalled();
    });

    it('reports an unregistered operator, names it, without resolving the fact', async () => {
      const h = harness({ CODE: 'A-1' });
      h.field('CODE');

      const result = await h.run([rule('R', 1, [condition('CODE', 'STARTS_WITH', 'A')])]);

      expect(result.rules[0].isMatched).toBe(false);
      expect(result.rules[0].conditions[0].error?.code).toBe('OPERATOR_NOT_REGISTERED');
      expect(result.rules[0].conditions[0].error?.message).toContain('STARTS_WITH');
      expect(h.resolverCalls.CODE).toBeUndefined();
    });

    it('reports an unregistered action type as failed, naming it, while the other actions still run', async () => {
      const h = harness();
      h.handlers.NOTIFY = vi.fn(async () => {});

      const result = await h.run([
        rule('R', 1, [], [action('OLD_ACTION', 1), action('NOTIFY', 2)]),
      ]);

      expect(result.rules[0].actions[0].status).toBe('failed');
      expect(result.rules[0].actions[0].error?.code).toBe('ACTION_TYPE_NOT_REGISTERED');
      expect(result.rules[0].actions[0].error?.message).toContain('OLD_ACTION');
      expect(result.rules[0].actions[1].status).toBe('succeeded');
      expect(h.handlers.NOTIFY).toHaveBeenCalledTimes(1);
    });
  });
});
