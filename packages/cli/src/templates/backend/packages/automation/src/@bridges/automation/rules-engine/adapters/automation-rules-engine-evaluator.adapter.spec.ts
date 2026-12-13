import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/index.js';
import {
  AutomationRulesEngineMoveToStateService,
  AutomationRulesEngineRegistryService,
  automationRulesEngineEquals,
  automationRulesEngineIn,
} from '@app/automation/shared/index.js';
import { DRIZZLE_CONNECTION, type RepositoryOptions } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import type {
  AutomationRulesEngineActionContext,
  AutomationRulesEngineEntityDeclaration,
} from '../ports/index.js';
import { AutomationRulesEngineEvaluatorAdapter } from './automation-rules-engine-evaluator.adapter.js';

type Item = { id: string; code: string; stateId: string };

const item: Item = { id: 'item-1', code: 'A-1', stateId: 's-received' };

const row = {
  rule: (id: string, rowId: number, priority: number, extra: Record<string, unknown> = {}) => ({
    id,
    rowId,
    name: `rule ${id}`,
    priority,
    isActive: true,
    isStopsEvaluation: false,
    conditions: [],
    actions: [],
    ...extra,
  }),
  condition: (
    rowId: number,
    fieldCode: string,
    operatorCode: string,
    value: string | null,
    values: string[] | null = null,
    fieldRow: Record<string, unknown> = {},
  ) => ({
    id: `c-${rowId}`,
    rowId,
    value,
    values,
    field: { id: `f-${fieldCode}`, code: fieldCode, ...fieldRow },
    operator: { id: `o-${operatorCode}`, code: operatorCode },
  }),
  action: (rowId: number, code: string, sort: number, parameters: unknown = null) => ({
    id: `a-${rowId}`,
    rowId,
    sort,
    parameters,
    actionType: { id: `t-${code}`, code },
  }),
};

describe('AutomationRulesEngineEvaluatorAdapter', () => {
  /** A transaction handle whose `transaction()` opens a fresh, identifiable savepoint handle. */
  const makeTransaction = (name: string) => {
    const handle = {
      marker: name,
      savepoints: [] as { marker: string }[],
      transaction: vi.fn(async (callback: (savepoint: unknown) => Promise<unknown>) => {
        const savepoint = { marker: `${name}/SAVEPOINT_${handle.savepoints.length + 1}` };
        handle.savepoints.push(savepoint);
        return callback(savepoint);
      }),
    };
    return handle;
  };

  const ownTransaction = makeTransaction('OWN_TX');
  const db = {
    transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback(ownTransaction),
    ),
  };
  const getRulesService = { main: vi.fn() };
  const moveToStateService = { main: vi.fn() };

  let adapter: AutomationRulesEngineEvaluatorAdapter;
  let registry: AutomationRulesEngineRegistryService;

  const declaration = (
    overrides: Partial<AutomationRulesEngineEntityDeclaration<Item>> = {},
  ): AutomationRulesEngineEntityDeclaration<Item> => ({
    entityType: 'Thing',
    label: 'Thing',
    fields: [{ code: 'CODE', label: 'Code', valueType: 'TEXT', resolve: (it) => it.code }],
    actions: [{ code: 'NOTIFY', label: 'Notify', execute: async () => {} }],
    ...overrides,
  });

  const register = (declared = declaration()) =>
    registry.registerEntity(declared as unknown as AutomationRulesEngineEntityDeclaration);

  beforeEach(async () => {
    vi.clearAllMocks();
    ownTransaction.savepoints.length = 0;
    getRulesService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationRulesEngineEvaluatorAdapter,
        AutomationRulesEngineRegistryService,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AutomationGetRulesEngineRulesService, useValue: getRulesService },
        { provide: AutomationRulesEngineMoveToStateService, useValue: moveToStateService },
      ],
    }).compile();

    adapter = moduleRef.get(AutomationRulesEngineEvaluatorAdapter);
    registry = moduleRef.get(AutomationRulesEngineRegistryService);
    registry.registerOperator({
      code: 'EQUALS',
      label: 'Equals',
      valueKind: 'SINGLE',
      valueTypes: ['TEXT'],
      evaluate: automationRulesEngineEquals,
    });
    registry.registerOperator({
      code: 'IN',
      label: 'Is one of',
      valueKind: 'LIST',
      valueTypes: ['TEXT'],
      evaluate: automationRulesEngineIn,
    });
  });

  it('throws, opening no transaction and loading no rule, when no registration declared the entityType', async () => {
    await expect(adapter.evaluate('Unknown', item, {})).rejects.toThrow(/Unknown/);

    expect(db.transaction).not.toHaveBeenCalled();
    expect(getRulesService.main).not.toHaveBeenCalled();
  });

  it('loads only the active rules of the entity, with their conditions, operators, fields and action types', async () => {
    register();

    await adapter.evaluate('Thing', item, {});

    expect(getRulesService.main).toHaveBeenCalledTimes(1);
    expect(getRulesService.main.mock.calls[0][0]).toEqual({
      where: { isActive: { eq: true }, entity: { entityType: { eq: 'Thing' } } },
      relations: {
        conditions: { relations: { field: true, operator: true } },
        actions: { relations: { actionType: true } },
      },
    });
  });

  describe('condition operands and line fields', () => {
    const lineDeclaration = (isLine: boolean | undefined, fact: unknown) =>
      declaration({
        fields: [
          {
            code: 'LOCATOR',
            label: 'Locator',
            valueType: 'TEXT',
            isLine,
            resolve: () => fact,
          },
        ],
      });

    it('maps the values of the condition row, so a list operator sees its operand', async () => {
      register(lineDeclaration(undefined, 'B'));
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, {
          conditions: [row.condition(1, 'LOCATOR', 'IN', null, ['A', 'B'])],
        }),
        row.rule('r2', 2, 2, {
          conditions: [row.condition(2, 'LOCATOR', 'IN', null, ['X', 'Y'])],
        }),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(result.rules.map((rule) => rule.isMatched)).toEqual([true, false]);
      expect(result.rules[0].conditions[0]).toMatchObject({ values: ['A', 'B'], value: null });
    });

    it('reads isLine from the in-memory declaration: a line field matches on any position', async () => {
      register(lineDeclaration(true, ['A', 'B']));
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, { conditions: [row.condition(1, 'LOCATOR', 'EQUALS', 'B')] }),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(result.rules[0].isMatched).toBe(true);
    });

    it('ignores isLine on the catalog row: a declaration without it stays scalar', async () => {
      register(lineDeclaration(undefined, ['A', 'B']));
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, {
          conditions: [row.condition(1, 'LOCATOR', 'EQUALS', 'B', null, { isLine: true })],
        }),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(result.rules[0].isMatched).toBe(false);
    });
  });

  describe('transaction', () => {
    it('joins the consumer transaction when given, opening none of its own', async () => {
      const consumerTransaction = makeTransaction('CONSUMER_TX');
      const seen: RepositoryOptions[] = [];
      register(
        declaration({
          fields: [
            {
              code: 'CODE',
              label: 'Code',
              valueType: 'TEXT',
              resolve: (_it, options) => {
                seen.push(options);
                return 'A-1';
              },
            },
          ],
        }),
      );
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, { conditions: [row.condition(1, 'CODE', 'EQUALS', 'A-1')] }),
      ]);
      const options = { transaction: consumerTransaction, auditing: null } as RepositoryOptions;

      await adapter.evaluate('Thing', item, options);

      expect(db.transaction).not.toHaveBeenCalled();
      expect(getRulesService.main.mock.calls[0][2].repositoryOptions.transaction).toBe(
        consumerTransaction,
      );
      expect(seen[0].transaction).toBe(consumerTransaction);
      expect(seen[0].auditing).toBeNull();
    });

    it('opens its own transaction otherwise and runs everything inside it', async () => {
      const seen: RepositoryOptions[] = [];
      register(
        declaration({
          fields: [
            {
              code: 'CODE',
              label: 'Code',
              valueType: 'TEXT',
              resolve: (_it, options) => {
                seen.push(options);
                return 'A-1';
              },
            },
          ],
        }),
      );
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, { conditions: [row.condition(1, 'CODE', 'EQUALS', 'A-1')] }),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(getRulesService.main.mock.calls[0][2].repositoryOptions.transaction).toBe(
        ownTransaction,
      );
      expect(seen[0].transaction).toBe(ownTransaction);
      expect(result.rules[0].isMatched).toBe(true);
    });
  });

  describe('actions', () => {
    it('runs every action in its own savepoint of the run transaction and hands it over as options', async () => {
      const consumerTransaction = makeTransaction('CONSUMER_TX');
      const seen: RepositoryOptions[] = [];
      register(
        declaration({
          actions: [
            {
              code: 'NOTIFY',
              label: 'Notify',
              execute: async (context) => {
                seen.push(context.options);
              },
            },
          ],
        }),
      );
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, {
          actions: [row.action(1, 'NOTIFY', 1), row.action(2, 'NOTIFY', 2)],
        }),
      ]);

      await adapter.evaluate('Thing', item, {
        transaction: consumerTransaction,
      } as RepositoryOptions);

      expect(consumerTransaction.transaction).toHaveBeenCalledTimes(2);
      expect(seen.map((o) => o.transaction)).toEqual(consumerTransaction.savepoints);
    });

    it('excludes an action whose declaration names an action type collected in the same call', async () => {
      const approve = vi.fn(async () => {});
      const hold = vi.fn(async () => {});
      register(
        declaration({
          actions: [
            { code: 'HOLD', label: 'Hold', execute: hold },
            { code: 'APPROVE', label: 'Approve', excludes: ['HOLD'], execute: approve },
          ],
        }),
      );
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, { name: 'Hold big', actions: [row.action(1, 'HOLD', 1)] }),
        row.rule('r2', 2, 2, { actions: [row.action(2, 'APPROVE', 1)] }),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(hold).toHaveBeenCalledTimes(1);
      expect(approve).not.toHaveBeenCalled();
      expect(result.rules[1].actions[0]).toMatchObject({
        actionTypeCode: 'APPROVE',
        status: 'excluded',
        error: { code: 'ACTION_EXCLUDED' },
      });
    });

    it('does not abort the run when an action throws: it is reported failed and the consumer transaction goes on', async () => {
      register(
        declaration({
          actions: [
            {
              code: 'NOTIFY',
              label: 'Notify',
              execute: async () => {
                throw new Error('boom');
              },
            },
          ],
        }),
      );
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, { actions: [row.action(1, 'NOTIFY', 1)] }),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(result.rules[0].actions[0]).toMatchObject({
        status: 'failed',
        error: { code: 'ACTION_FAILED', message: 'boom' },
      });
    });

    it('gives the action exactly the entity, the item, the parameters, the options and the run memo', async () => {
      let context: AutomationRulesEngineActionContext<Item> | undefined;
      const resolve = vi.fn((it: Item) => it.code);
      register(
        declaration({
          fields: [{ code: 'CODE', label: 'Code', valueType: 'TEXT', resolve }],
          actions: [
            {
              code: 'NOTIFY',
              label: 'Notify',
              execute: async (received) => {
                context = received;
                await received.facts.get('CODE');
              },
            },
          ],
        }),
      );
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, {
          conditions: [row.condition(1, 'CODE', 'EQUALS', 'A-1')],
          actions: [row.action(1, 'NOTIFY', 1, { days: 3 })],
        }),
      ]);

      await adapter.evaluate('Thing', item, {});

      expect(context).toMatchObject({
        entityType: 'Thing',
        item,
        parameters: { days: 3 },
      });
      expect(Object.keys(context!).sort()).toEqual([
        'entityType',
        'facts',
        'item',
        'options',
        'parameters',
      ]);
      // The condition and the action read the same memoised fact: the run's almanac.
      expect(resolve).toHaveBeenCalledTimes(1);
    });

    it('hands over {} as the parameters of an action row that has none', async () => {
      let parameters: unknown;
      register(
        declaration({
          actions: [
            {
              code: 'NOTIFY',
              label: 'Notify',
              execute: async (context) => {
                parameters = context.parameters;
              },
            },
          ],
        }),
      );
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, { actions: [row.action(1, 'NOTIFY', 1, null)] }),
      ]);

      await adapter.evaluate('Thing', item, {});

      expect(parameters).toEqual({});
    });
  });

  describe('MOVE_TO_STATE', () => {
    const binding = {
      field: 'stateId',
      readStateId: vi.fn((it: Item) => it.stateId),
      writeStateId: vi.fn(),
    };

    it('delegates to the engine service with the consumer binding, the action savepoint and ONE run state shared by every move', async () => {
      moveToStateService.main.mockResolvedValue({ toStateCode: 'READY' });
      register(declaration({ stateMachines: [binding] }));
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, {
          actions: [
            row.action(1, 'MOVE_TO_STATE', 1, { stateCode: 'READY' }),
            row.action(2, 'MOVE_TO_STATE', 2, { stateCode: 'SENT' }),
          ],
        }),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(moveToStateService.main).toHaveBeenCalledTimes(2);

      const [first, second] = moveToStateService.main.mock.calls.map((call) => call[0]);

      expect(first).toMatchObject({
        entityType: 'Thing',
        item,
        parameters: { stateCode: 'READY' },
        stateBindings: [binding],
      });
      expect(first.runState).toEqual({ stateId: 's-received' });
      expect(first.runState).toBe(second.runState);
      expect(first.options.transaction).toBe(ownTransaction.savepoints[0]);
      expect(second.options.transaction).toBe(ownTransaction.savepoints[1]);
      expect(result.rules[0].actions[0]).toMatchObject({
        actionTypeCode: 'MOVE_TO_STATE',
        status: 'succeeded',
        output: { toStateCode: 'READY' },
      });
    });

    it('takes the built-in move as an excluder: a consumer action excluding MOVE_TO_STATE is excluded while the move succeeds', async () => {
      moveToStateService.main.mockResolvedValue({ toStateCode: 'READY' });
      const execute = vi.fn(async () => {});
      register(
        declaration({
          stateMachines: [binding],
          actions: [{ code: 'NOTIFY', label: 'Notify', excludes: ['MOVE_TO_STATE'], execute }],
        }),
      );
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, {
          actions: [
            row.action(1, 'NOTIFY', 1),
            row.action(2, 'MOVE_TO_STATE', 2, { stateCode: 'READY' }),
          ],
        }),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(result.rules[0].actions[0]).toMatchObject({
        actionTypeCode: 'NOTIFY',
        status: 'excluded',
        error: { code: 'ACTION_EXCLUDED', message: expect.stringContaining('MOVE_TO_STATE') },
      });
      expect(result.rules[0].actions[1]).toMatchObject({
        actionTypeCode: 'MOVE_TO_STATE',
        status: 'succeeded',
      });
      expect(execute).not.toHaveBeenCalled();
      expect(moveToStateService.main).toHaveBeenCalledTimes(1);
    });

    it('reads one run state per bound field and shares each across the moves of the run', async () => {
      const reviewBinding = {
        field: 'reviewStateId',
        readStateId: vi.fn(() => 's-pending'),
        writeStateId: vi.fn(),
      };
      moveToStateService.main.mockResolvedValue({});
      register(declaration({ stateMachines: [binding, reviewBinding] }));
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, {
          actions: [
            row.action(1, 'MOVE_TO_STATE', 1, { stateCode: 'stateId:READY' }),
            row.action(2, 'MOVE_TO_STATE', 2, { stateCode: 'reviewStateId:APPROVED' }),
          ],
        }),
      ]);

      await adapter.evaluate('Thing', item, {});

      const [first, second] = moveToStateService.main.mock.calls.map((call) => call[0]);

      expect(first.stateBindings).toEqual([binding, reviewBinding]);
      expect(first.runState).toEqual({ stateId: 's-received', reviewStateId: 's-pending' });
      expect(first.runState).toBe(second.runState);
    });

    it('reports a MOVE_TO_STATE row as an unregistered action type when the entity declares no state binding', async () => {
      register(declaration());
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, {
          actions: [row.action(1, 'MOVE_TO_STATE', 1, { stateCode: 'READY' })],
        }),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(result.rules[0].actions[0].error?.code).toBe('ACTION_TYPE_NOT_REGISTERED');
      expect(moveToStateService.main).not.toHaveBeenCalled();
    });
  });

  describe('stop flag', () => {
    const notifyRuns: string[] = [];

    beforeEach(() => {
      notifyRuns.length = 0;
      register(
        declaration({
          actions: [
            {
              code: 'NOTIFY',
              label: 'Notify',
              execute: async (context) => {
                notifyRuns.push(context.parameters.tag as string);
              },
            },
          ],
        }),
      );
    });

    it('carries isStopsEvaluation of the loaded rule into the run: the matched flagged rule runs its actions, ends the evaluation and is named', async () => {
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 10, { actions: [row.action(1, 'NOTIFY', 1, { tag: 'first' })] }),
        row.rule('r2', 2, 20, {
          isStopsEvaluation: true,
          actions: [row.action(2, 'NOTIFY', 1, { tag: 'stopper' })],
        }),
        row.rule('r3', 3, 30, { actions: [row.action(3, 'NOTIFY', 1, { tag: 'never' })] }),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(result.rules.map((rule) => rule.ruleId)).toEqual(['r1', 'r2']);
      expect(result.stoppedAtRuleId).toBe('r2');
      expect(notifyRuns).toEqual(['first', 'stopper']);
    });

    it('reports stoppedAtRuleId null and evaluates every rule when no matched rule is flagged', async () => {
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 10),
        // Flagged but not matched: stops nothing.
        row.rule('r2', 2, 20, {
          isStopsEvaluation: true,
          conditions: [row.condition(1, 'CODE', 'EQUALS', 'ZZZ')],
        }),
        row.rule('r3', 3, 30),
      ]);

      const result = await adapter.evaluate('Thing', item, {});

      expect(result.rules.map((rule) => rule.ruleId)).toEqual(['r1', 'r2', 'r3']);
      expect(result.stoppedAtRuleId).toBeNull();
    });

    it('does not load an inactive flagged rule, so it stops nothing', async () => {
      const stored = [
        row.rule('r1', 1, 10, { isActive: false, isStopsEvaluation: true }),
        row.rule('r2', 2, 20),
      ];
      // Applies the isActive filter of the query the adapter sends, as the real service does.
      getRulesService.main.mockImplementation(
        async (query: { where: { isActive?: { eq: boolean } } }) =>
          stored.filter((rule) => !query.where.isActive?.eq || rule.isActive),
      );

      const result = await adapter.evaluate('Thing', item, {});

      expect(result.rules.map((rule) => rule.ruleId)).toEqual(['r2']);
      expect(result.stoppedAtRuleId).toBeNull();
    });
  });

  it('turns the loaded rows into an ordered, complete result', async () => {
    register();
    getRulesService.main.mockResolvedValue([
      row.rule('late', 2, 20, { conditions: [row.condition(3, 'CODE', 'EQUALS', 'A-1')] }),
      row.rule('early', 1, 10, {
        conditions: [row.condition(1, 'CODE', 'EQUALS', 'ZZZ')],
        actions: [row.action(1, 'NOTIFY', 1)],
      }),
    ]);

    const result = await adapter.evaluate('Thing', item, {});

    expect(result.entityType).toBe('Thing');
    expect(result.itemId).toBe('item-1');
    expect(result.rules.map((r) => [r.ruleId, r.isMatched])).toEqual([
      ['early', false],
      ['late', true],
    ]);
    expect(result.rules[0].conditions[0]).toEqual({
      conditionId: 'c-1',
      fieldCode: 'CODE',
      operatorCode: 'EQUALS',
      value: 'ZZZ',
      values: null,
      fact: 'A-1',
      outcome: 'not-held',
    });
  });
});
