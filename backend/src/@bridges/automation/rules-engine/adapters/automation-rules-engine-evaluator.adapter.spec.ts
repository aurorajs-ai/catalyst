import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/index.js';
import {
  AutomationRulesEngineDestinationResolverService,
  AutomationRulesEngineMoveToStateService,
  AutomationRulesEngineRegistryService,
  automationRulesEngineEquals,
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
    conditions: [],
    actions: [],
    ...extra,
  }),
  condition: (rowId: number, fieldCode: string, operatorCode: string, value: string | null) => ({
    id: `c-${rowId}`,
    rowId,
    value,
    field: { id: `f-${fieldCode}`, code: fieldCode },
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
  const destinationResolver = { findByCode: vi.fn(), findByField: vi.fn() };
  const moveToStateService = { main: vi.fn() };

  let adapter: AutomationRulesEngineEvaluatorAdapter;
  let registry: AutomationRulesEngineRegistryService;

  const declaration = (
    overrides: Partial<AutomationRulesEngineEntityDeclaration<Item>> = {},
  ): AutomationRulesEngineEntityDeclaration<Item> => ({
    entityType: 'Thing',
    label: 'Thing',
    fields: [{ code: 'CODE', label: 'Code', resolve: (it) => it.code }],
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
        { provide: AutomationRulesEngineDestinationResolverService, useValue: destinationResolver },
        { provide: AutomationRulesEngineMoveToStateService, useValue: moveToStateService },
      ],
    }).compile();

    adapter = moduleRef.get(AutomationRulesEngineEvaluatorAdapter);
    registry = moduleRef.get(AutomationRulesEngineRegistryService);
    registry.registerOperator({
      code: 'EQUALS',
      label: 'Equals',
      requiresValue: true,
      evaluate: automationRulesEngineEquals,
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

    it('passes the destination resolver and the run memo to the action context', async () => {
      destinationResolver.findByCode.mockResolvedValue({ code: '1', name: 'One', mailboxes: [] });
      destinationResolver.findByField.mockResolvedValue(null);
      let context: AutomationRulesEngineActionContext<Item> | undefined;
      const resolve = vi.fn((it: Item) => it.code);
      register(
        declaration({
          fields: [{ code: 'CODE', label: 'Code', resolve }],
          actions: [
            {
              code: 'NOTIFY',
              label: 'Notify',
              execute: async (received) => {
                context = received;
                await received.facts.get('CODE');
                await received.destinations.findByCode('1');
                await received.destinations.findByField('CODE');
              },
            },
          ],
        }),
      );
      getRulesService.main.mockResolvedValue([
        row.rule('r1', 1, 1, {
          conditions: [row.condition(1, 'CODE', 'EQUALS', 'A-1')],
          actions: [row.action(1, 'NOTIFY', 1, { destinationCode: '1' })],
        }),
      ]);

      await adapter.evaluate('Thing', item, {});

      expect(context).toMatchObject({
        entityType: 'Thing',
        item,
        parameters: { destinationCode: '1' },
      });
      expect(destinationResolver.findByCode).toHaveBeenCalledWith('1', context!.options);
      expect(destinationResolver.findByField).toHaveBeenCalledWith(
        'CODE',
        expect.objectContaining({ get: expect.any(Function) }),
        context!.options,
      );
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
      readStateId: vi.fn((it: Item) => it.stateId),
      writeStateId: vi.fn(),
    };

    it('delegates to the engine service with the consumer binding, the action savepoint and ONE run state shared by every move', async () => {
      moveToStateService.main.mockResolvedValue({ toStateCode: 'READY' });
      register(declaration({ stateMachine: binding }));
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
        stateBinding: binding,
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
      fact: 'A-1',
      outcome: 'not-held',
    });
  });
});
