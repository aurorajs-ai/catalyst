import {
  AutomationCreateRulesEngineActionTypeService,
  AutomationGetRulesEngineActionTypesService,
  AutomationUpdateRulesEngineActionTypeByIdService,
} from '@app/automation/rules-engine-action-type/index.js';
import {
  AutomationCreateRulesEngineEntityService,
  AutomationFindRulesEngineEntityService,
} from '@app/automation/rules-engine-entity/index.js';
import {
  AutomationCreateRulesEngineFieldService,
  AutomationGetRulesEngineFieldsService,
  AutomationUpdateRulesEngineFieldByIdService,
} from '@app/automation/rules-engine-field/index.js';
import {
  AutomationCreateRulesEngineOperatorService,
  AutomationFindRulesEngineOperatorService,
  AutomationUpdateRulesEngineOperatorByIdService,
} from '@app/automation/rules-engine-operator/index.js';
import { AutomationRulesEngineRegistryService } from '@app/automation/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import { StringChunk } from 'drizzle-orm';
import {
  AUTOMATION_RULES_ENGINE_VALUE_KIND,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineOperatorDeclaration,
} from '../ports/index.js';
import { AutomationRulesEngineRegistrarAdapter } from './automation-rules-engine-registrar.adapter.js';

const options = async () => [];

/** What the catalog stores of the declared parameters: everything but the resolver. */
const FORWARD_PARAMETERS = [
  { code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: true },
  { code: 'partnerCode', label: 'Partner', type: 'REFERENCE', required: false },
];

const MOVE_TO_STATE_PARAMETERS = [
  { code: 'stateCode', label: 'State', type: 'OPTIONS', required: true },
];

function declaration(
  overrides: Partial<AutomationRulesEngineEntityDeclaration> = {},
): AutomationRulesEngineEntityDeclaration {
  return {
    entityType: 'FixtureStatefulItem',
    label: 'Stateful items',
    fields: [
      { code: 'CODE', label: 'Code', valueType: 'TEXT', resolve: () => 'A-1' },
      { code: 'CHANNEL', label: 'Channel', valueType: 'TEXT', resolve: () => '1' },
    ],
    actions: [
      {
        code: 'FORWARD',
        label: 'Forward',
        parameters: [
          { code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: true },
          { code: 'partnerCode', label: 'Partner', type: 'REFERENCE', required: false, options },
        ],
        execute: async () => {},
      },
      { code: 'FAIL', label: 'Fail', execute: async () => {} },
    ],
    ...overrides,
  };
}

const operator = (
  overrides: Partial<AutomationRulesEngineOperatorDeclaration> = {},
): AutomationRulesEngineOperatorDeclaration => ({
  code: 'STARTS_WITH',
  label: 'Starts with',
  valueKind: AUTOMATION_RULES_ENGINE_VALUE_KIND.SINGLE,
  valueTypes: ['TEXT', 'NUMBER'],
  evaluate: () => true,
  ...overrides,
});

/** Static text of a drizzle `sql` object, and its bound (interpolated) values. */
const sqlText = (query: unknown): string =>
  ((query as { queryChunks: unknown[] }).queryChunks ?? [])
    .map((chunk) => (chunk instanceof StringChunk ? chunk.value : '?'))
    .join(' ');
const boundParams = (query: unknown): unknown[] =>
  ((query as { queryChunks: unknown[] }).queryChunks ?? []).filter(
    (chunk) => !(chunk instanceof StringChunk),
  );

describe('AutomationRulesEngineRegistrarAdapter', () => {
  const tx = { marker: 'FAKE_TX_HANDLE', execute: vi.fn() };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)),
  };
  const findEntityService = { main: vi.fn() };
  const getFieldsService = { main: vi.fn() };
  const getActionTypesService = { main: vi.fn() };
  const findOperatorService = { main: vi.fn() };
  const createEntityService = { main: vi.fn() };
  const createFieldService = { main: vi.fn() };
  const createActionTypeService = { main: vi.fn() };
  const createOperatorService = { main: vi.fn() };
  const updateFieldService = { main: vi.fn() };
  const updateActionTypeService = { main: vi.fn() };
  const updateOperatorService = { main: vi.fn() };
  const creates = [
    createEntityService,
    createFieldService,
    createActionTypeService,
    createOperatorService,
    updateFieldService,
    updateActionTypeService,
    updateOperatorService,
  ];

  let adapter: AutomationRulesEngineRegistrarAdapter;
  let registry: AutomationRulesEngineRegistryService;

  const writeCount = () =>
    creates.reduce((sum, service) => sum + service.main.mock.calls.length, 0);

  beforeEach(async () => {
    vi.clearAllMocks();
    tx.execute.mockResolvedValue({ rows: [] });
    findEntityService.main.mockResolvedValue(null);
    getFieldsService.main.mockResolvedValue([]);
    getActionTypesService.main.mockResolvedValue([]);
    findOperatorService.main.mockResolvedValue(null);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationRulesEngineRegistrarAdapter,
        AutomationRulesEngineRegistryService,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AutomationFindRulesEngineEntityService, useValue: findEntityService },
        { provide: AutomationGetRulesEngineFieldsService, useValue: getFieldsService },
        { provide: AutomationGetRulesEngineActionTypesService, useValue: getActionTypesService },
        { provide: AutomationFindRulesEngineOperatorService, useValue: findOperatorService },
        { provide: AutomationCreateRulesEngineEntityService, useValue: createEntityService },
        { provide: AutomationCreateRulesEngineFieldService, useValue: createFieldService },
        {
          provide: AutomationCreateRulesEngineActionTypeService,
          useValue: createActionTypeService,
        },
        { provide: AutomationCreateRulesEngineOperatorService, useValue: createOperatorService },
        { provide: AutomationUpdateRulesEngineFieldByIdService, useValue: updateFieldService },
        {
          provide: AutomationUpdateRulesEngineActionTypeByIdService,
          useValue: updateActionTypeService,
        },
        {
          provide: AutomationUpdateRulesEngineOperatorByIdService,
          useValue: updateOperatorService,
        },
      ],
    }).compile();

    adapter = moduleRef.get(AutomationRulesEngineRegistrarAdapter);
    registry = moduleRef.get(AutomationRulesEngineRegistryService);
  });

  describe('registerEntity, concurrent boots', () => {
    it('takes a blocking transaction-scoped advisory lock on the tx before any read or write', async () => {
      const order: string[] = [];
      tx.execute.mockImplementation(async () => {
        order.push('lock');
        return { rows: [] };
      });
      findEntityService.main.mockImplementation(async () => {
        order.push('read');
        return null;
      });
      createEntityService.main.mockImplementation(async () => {
        order.push('write');
      });

      await adapter.registerEntity(declaration());

      expect(tx.execute).toHaveBeenCalledTimes(1);
      const lockQuery = tx.execute.mock.calls[0][0];
      expect(sqlText(lockQuery)).toContain('pg_advisory_xact_lock');
      expect(sqlText(lockQuery)).not.toContain('pg_try_');
      expect(boundParams(lockQuery)).toEqual([expect.any(Number)]);
      expect(order.slice(0, 2)).toEqual(['lock', 'read']);
    });
  });

  describe('registerEntity, first boot', () => {
    it('creates the entity, its fields and its action types in ONE transaction, all on the same handle', async () => {
      await adapter.registerEntity(declaration());

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(createEntityService.main).toHaveBeenCalledTimes(1);
      expect(createFieldService.main).toHaveBeenCalledTimes(2);
      expect(createActionTypeService.main).toHaveBeenCalledTimes(2);

      for (const service of [createEntityService, createFieldService, createActionTypeService]) {
        for (const call of service.main.mock.calls) {
          expect(call[1].repositoryOptions.transaction).toBe(tx);
        }
      }
    });

    it('links every field and action type to the entity it just created, by code and label', async () => {
      await adapter.registerEntity(declaration());

      const entity = createEntityService.main.mock.calls[0][0];

      expect(entity).toMatchObject({ entityType: 'FixtureStatefulItem', label: 'Stateful items' });
      expect(entity.id).toEqual(expect.any(String));
      expect(createFieldService.main.mock.calls.map((c) => c[0])).toEqual([
        expect.objectContaining({
          entityId: entity.id,
          code: 'CODE',
          label: 'Code',
          valueType: 'TEXT',
        }),
        expect.objectContaining({
          entityId: entity.id,
          code: 'CHANNEL',
          label: 'Channel',
          valueType: 'TEXT',
        }),
      ]);
      expect(createActionTypeService.main.mock.calls.map((c) => c[0])).toEqual([
        expect.objectContaining({
          entityId: entity.id,
          code: 'FORWARD',
          label: 'Forward',
          parameters: FORWARD_PARAMETERS,
        }),
        expect.objectContaining({
          entityId: entity.id,
          code: 'FAIL',
          label: 'Fail',
          parameters: null,
        }),
      ]);
    });

    it('creates a field with its isLine flag, false when undeclared', async () => {
      const declared = declaration();
      declared.fields.push({
        code: 'LOCATOR',
        label: 'Locator',
        valueType: 'TEXT',
        isLine: true,
        resolve: () => [],
      });

      await adapter.registerEntity(declared);

      expect(createFieldService.main.mock.calls.map((c) => [c[0].code, c[0].isLine])).toEqual([
        ['CODE', false],
        ['CHANNEL', false],
        ['LOCATOR', true],
      ]);
    });

    it('stores the declared parameters without their resolvers', async () => {
      await adapter.registerEntity(declaration());

      const forward = createActionTypeService.main.mock.calls[0][0];

      expect(forward.parameters).toEqual(FORWARD_PARAMETERS);
      expect(JSON.stringify(forward.parameters)).not.toContain('options');
    });

    it('adds the MOVE_TO_STATE action type only when the declaration binds a state machine', async () => {
      await adapter.registerEntity(declaration());
      expect(createActionTypeService.main.mock.calls.map((c) => c[0].code)).toEqual([
        'FORWARD',
        'FAIL',
      ]);

      vi.clearAllMocks();
      findEntityService.main.mockResolvedValue(null);
      getFieldsService.main.mockResolvedValue([]);
      getActionTypesService.main.mockResolvedValue([]);

      await adapter.registerEntity(
        declaration({
          entityType: 'Bound',
          stateMachines: [
            { field: 'stateId', readStateId: () => 's', writeStateId: async () => {} },
          ],
        }),
      );

      expect(createActionTypeService.main.mock.calls.map((c) => c[0].code)).toEqual([
        'FORWARD',
        'FAIL',
        'MOVE_TO_STATE',
      ]);
    });

    it('ensures MOVE_TO_STATE with its required stateCode parameter', async () => {
      await adapter.registerEntity(
        declaration({
          stateMachines: [
            { field: 'stateId', readStateId: () => 's', writeStateId: async () => {} },
          ],
        }),
      );

      const moveToState = createActionTypeService.main.mock.calls
        .map((c) => c[0])
        .find((payload) => payload.code === 'MOVE_TO_STATE');

      expect(moveToState).toMatchObject({
        label: 'Move to state',
        parameters: MOVE_TO_STATE_PARAMETERS,
      });
    });

    it('puts the declaration in the registry once the catalog is ensured', async () => {
      const declared = declaration();

      await adapter.registerEntity(declared);

      expect(registry.findEntity('FixtureStatefulItem')).toBe(declared);
    });
  });

  describe('registerEntity, later boots', () => {
    const existingEntity = {
      id: 'entity-1',
      entityType: 'FixtureStatefulItem',
      label: 'Renamed by the client',
    };

    it('writes nothing when every row already exists, and never updates a client-edited label', async () => {
      findEntityService.main.mockResolvedValue(existingEntity);
      getFieldsService.main.mockResolvedValue([
        { id: 'f1', code: 'CODE', label: 'Client label', valueType: 'TEXT', isLine: false },
        { id: 'f2', code: 'CHANNEL', label: 'Channel', valueType: 'TEXT', isLine: false },
      ]);
      getActionTypesService.main.mockResolvedValue([
        { id: 'a1', code: 'FORWARD', label: 'x', parameters: FORWARD_PARAMETERS },
        { id: 'a2', code: 'FAIL', label: 'y', parameters: null },
      ]);

      await adapter.registerEntity(declaration());

      expect(writeCount()).toBe(0);
      expect(registry.findEntity('FixtureStatefulItem')).toBeDefined();
    });

    it('reads the existing fields and action types of THE found entity', async () => {
      findEntityService.main.mockResolvedValue(existingEntity);

      await adapter.registerEntity(declaration());

      expect(getFieldsService.main.mock.calls[0][0]).toEqual({
        where: { entityId: { eq: 'entity-1' } },
      });
      expect(getActionTypesService.main.mock.calls[0][0]).toEqual({
        where: { entityId: { eq: 'entity-1' } },
      });
    });

    it('creates only the codes that are missing, under the existing entity', async () => {
      findEntityService.main.mockResolvedValue(existingEntity);
      getFieldsService.main.mockResolvedValue([
        { id: 'f1', code: 'CODE', label: 'Code', valueType: 'TEXT', isLine: false },
      ]);
      getActionTypesService.main.mockResolvedValue([
        { id: 'a2', code: 'FAIL', label: 'Fail', parameters: null },
      ]);

      await adapter.registerEntity(declaration());

      expect(createEntityService.main).not.toHaveBeenCalled();
      expect(createFieldService.main.mock.calls.map((c) => c[0])).toEqual([
        expect.objectContaining({ entityId: 'entity-1', code: 'CHANNEL' }),
      ]);
      expect(createActionTypeService.main.mock.calls.map((c) => c[0])).toEqual([
        expect.objectContaining({ entityId: 'entity-1', code: 'FORWARD' }),
      ]);
    });

    it('keeps in the catalog a code the declaration no longer lists, creating nothing for it', async () => {
      findEntityService.main.mockResolvedValue(existingEntity);
      getFieldsService.main.mockResolvedValue([
        { id: 'f1', code: 'CODE', label: 'Code', valueType: 'TEXT', isLine: false },
        { id: 'f2', code: 'CHANNEL', label: 'Channel', valueType: 'TEXT', isLine: false },
        { id: 'f3', code: 'LEGACY', label: 'Legacy', valueType: 'NUMBER' },
      ]);
      getActionTypesService.main.mockResolvedValue([
        { id: 'a1', code: 'FORWARD', label: 'x', parameters: FORWARD_PARAMETERS },
        { id: 'a2', code: 'FAIL', label: 'y', parameters: null },
        { id: 'a3', code: 'GONE', label: 'Gone', parameters: MOVE_TO_STATE_PARAMETERS },
      ]);

      await expect(adapter.registerEntity(declaration())).resolves.toBeUndefined();

      expect(writeCount()).toBe(0);
    });

    describe('code-owned metadata', () => {
      const matchingFields = () => [
        { id: 'f1', code: 'CODE', label: 'Client label', valueType: 'TEXT', isLine: false },
        { id: 'f2', code: 'CHANNEL', label: 'Channel', valueType: 'TEXT', isLine: false },
      ];
      const matchingActionTypes = () => [
        { id: 'a1', code: 'FORWARD', label: 'Client forward', parameters: FORWARD_PARAMETERS },
        { id: 'a2', code: 'FAIL', label: 'Fail', parameters: null },
      ];

      beforeEach(() => {
        findEntityService.main.mockResolvedValue(existingEntity);
        getFieldsService.main.mockResolvedValue(matchingFields());
        getActionTypesService.main.mockResolvedValue(matchingActionTypes());
      });

      it('rewrites only the value type of a field whose declared type changed, never its label', async () => {
        const changed = declaration();
        changed.fields[0].valueType = 'OPTIONS';
        changed.fields[0].options = options;

        await adapter.registerEntity(changed);

        expect(updateFieldService.main).toHaveBeenCalledTimes(1);
        expect(updateFieldService.main.mock.calls[0][0]).toEqual({
          id: 'f1',
          valueType: 'OPTIONS',
        });
        expect(updateActionTypeService.main).not.toHaveBeenCalled();
        expect(createFieldService.main).not.toHaveBeenCalled();
      });

      it('rewrites only isLine of a field declared as a line field, never its label', async () => {
        const changed = declaration();
        changed.fields[1].isLine = true;

        await adapter.registerEntity(changed);

        expect(updateFieldService.main.mock.calls.map((c) => c[0])).toEqual([
          { id: 'f2', isLine: true },
        ]);
      });

      it('rewrites isLine back to false when a stored line field is declared without the flag', async () => {
        getFieldsService.main.mockResolvedValue([
          { ...matchingFields()[0], isLine: true },
          matchingFields()[1],
        ]);

        await adapter.registerEntity(declaration());

        expect(updateFieldService.main.mock.calls.map((c) => c[0])).toEqual([
          { id: 'f1', isLine: false },
        ]);
      });

      it('writes nothing when a stored line field is declared as a line field again', async () => {
        getFieldsService.main.mockResolvedValue([
          { ...matchingFields()[0], isLine: true },
          matchingFields()[1],
        ]);
        const same = declaration();
        same.fields[0].isLine = true;

        await adapter.registerEntity(same);

        expect(writeCount()).toBe(0);
      });

      it('rewrites only the parameters of an action type whose declaration changed, never its label', async () => {
        const changed = declaration();
        changed.actions[0].parameters = [
          { code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: false },
        ];

        await adapter.registerEntity(changed);

        expect(updateActionTypeService.main).toHaveBeenCalledTimes(1);
        expect(updateActionTypeService.main.mock.calls[0][0]).toEqual({
          id: 'a1',
          parameters: [
            { code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: false },
          ],
        });
        expect(updateFieldService.main).not.toHaveBeenCalled();
      });

      it('clears the stored parameters when the declaration no longer has any', async () => {
        const changed = declaration();
        delete changed.actions[0].parameters;

        await adapter.registerEntity(changed);

        expect(updateActionTypeService.main.mock.calls.map((c) => c[0])).toEqual([
          { id: 'a1', parameters: null },
        ]);
      });

      it('writes the metadata on the same transaction handle as the creates', async () => {
        const changed = declaration();
        changed.fields[0].valueType = 'NUMBER';
        changed.actions[1].parameters = [
          { code: 'reason', label: 'Reason', type: 'TEXT', required: false },
        ];
        getFieldsService.main.mockResolvedValue([matchingFields()[0]]);

        await adapter.registerEntity(changed);

        expect(db.transaction).toHaveBeenCalledTimes(1);

        for (const service of [updateFieldService, updateActionTypeService, createFieldService]) {
          expect(service.main).toHaveBeenCalled();

          for (const call of service.main.mock.calls) {
            const handlerMeta = call[call.length - 1];

            expect(handlerMeta.repositoryOptions.transaction).toBe(tx);
          }
        }
      });

      it('syncs the MOVE_TO_STATE parameters of a row stored without them', async () => {
        getActionTypesService.main.mockResolvedValue([
          ...matchingActionTypes(),
          { id: 'a3', code: 'MOVE_TO_STATE', label: 'Move', parameters: null },
        ]);

        await adapter.registerEntity(
          declaration({
            stateMachines: [
              { field: 'stateId', readStateId: () => 's', writeStateId: async () => {} },
            ],
          }),
        );

        expect(updateActionTypeService.main.mock.calls.map((c) => c[0])).toEqual([
          { id: 'a3', parameters: MOVE_TO_STATE_PARAMETERS },
        ]);
      });

      it('writes nothing when MOVE_TO_STATE already holds its parameters', async () => {
        getActionTypesService.main.mockResolvedValue([
          ...matchingActionTypes(),
          { id: 'a3', code: 'MOVE_TO_STATE', label: 'Move', parameters: MOVE_TO_STATE_PARAMETERS },
        ]);

        await adapter.registerEntity(
          declaration({
            stateMachines: [
              { field: 'stateId', readStateId: () => 's', writeStateId: async () => {} },
            ],
          }),
        );

        expect(writeCount()).toBe(0);
      });
    });
  });

  describe('registerEntity, rejections', () => {
    it('writes nothing and registers nothing for an invalid declaration', async () => {
      const invalid = declaration();
      invalid.fields[1].code = 'CODE';

      await expect(adapter.registerEntity(invalid)).rejects.toThrow(/FixtureStatefulItem.*CODE/);

      expect(db.transaction).not.toHaveBeenCalled();
      expect(writeCount()).toBe(0);
      expect(registry.findEntity('FixtureStatefulItem')).toBeUndefined();
    });

    it('rejects a second registration of the same entityType before any write', async () => {
      const first = declaration();
      await adapter.registerEntity(first);
      vi.clearAllMocks();

      await expect(adapter.registerEntity(declaration())).rejects.toThrow(/FixtureStatefulItem/);

      expect(db.transaction).not.toHaveBeenCalled();
      expect(registry.findEntity('FixtureStatefulItem')).toBe(first);
    });

    it('does not fill the registry when the catalog write fails', async () => {
      createFieldService.main.mockRejectedValue(new Error('unique violation'));

      await expect(adapter.registerEntity(declaration())).rejects.toThrow('unique violation');

      expect(registry.findEntity('FixtureStatefulItem')).toBeUndefined();
    });
  });

  describe('registerOperator', () => {
    it('ensures the operator row with its valueKind and valueTypes and fills the registry', async () => {
      const declared = operator({ valueKind: AUTOMATION_RULES_ENGINE_VALUE_KIND.LIST });

      await adapter.registerOperator(declared);

      expect(findOperatorService.main.mock.calls[0][0]).toEqual({
        where: { code: { eq: 'STARTS_WITH' } },
      });
      expect(createOperatorService.main).toHaveBeenCalledTimes(1);
      expect(createOperatorService.main.mock.calls[0][0]).toEqual({
        id: expect.any(String),
        code: 'STARTS_WITH',
        label: 'Starts with',
        valueKind: 'LIST',
        valueTypes: ['TEXT', 'NUMBER'],
      });
      expect(registry.findOperator('STARTS_WITH')).toBe(declared);
    });

    it('writes nothing when the row exists with the declared valueKind and valueTypes, but still fills the registry', async () => {
      findOperatorService.main.mockResolvedValue({
        id: 'o1',
        code: 'STARTS_WITH',
        label: 'Client label',
        valueKind: 'SINGLE',
        valueTypes: ['TEXT', 'NUMBER'],
      });
      const declared = operator();

      await adapter.registerOperator(declared);

      expect(writeCount()).toBe(0);
      expect(registry.findOperator('STARTS_WITH')).toBe(declared);
    });

    it('rewrites only the valueKind of an existing operator whose declaration changed, never its label', async () => {
      findOperatorService.main.mockResolvedValue({
        id: 'o1',
        code: 'STARTS_WITH',
        label: 'Client label',
        valueKind: 'SINGLE',
        valueTypes: ['TEXT', 'NUMBER'],
      });

      await adapter.registerOperator(
        operator({ label: 'Renamed in code', valueKind: AUTOMATION_RULES_ENGINE_VALUE_KIND.LIST }),
      );

      expect(updateOperatorService.main).toHaveBeenCalledTimes(1);
      expect(updateOperatorService.main.mock.calls[0][0]).toEqual({ id: 'o1', valueKind: 'LIST' });
      expect(createOperatorService.main).not.toHaveBeenCalled();
    });

    it('rewrites only the valueTypes of an existing operator whose declaration changed, never its label', async () => {
      findOperatorService.main.mockResolvedValue({
        id: 'o1',
        code: 'STARTS_WITH',
        label: 'Client label',
        valueKind: 'SINGLE',
        valueTypes: ['TEXT', 'NUMBER'],
      });

      await adapter.registerOperator(
        operator({ label: 'Renamed in code', valueTypes: ['TEXT', 'NUMBER', 'BOOLEAN'] }),
      );

      expect(updateOperatorService.main).toHaveBeenCalledTimes(1);
      expect(updateOperatorService.main.mock.calls[0][0]).toEqual({
        id: 'o1',
        valueTypes: ['TEXT', 'NUMBER', 'BOOLEAN'],
      });
      expect(createOperatorService.main).not.toHaveBeenCalled();
    });

    it('rewrites valueKind and valueTypes together when both differ', async () => {
      findOperatorService.main.mockResolvedValue({
        id: 'o1',
        code: 'STARTS_WITH',
        label: 'Client label',
        valueKind: 'SINGLE',
        valueTypes: ['TEXT', 'NUMBER'],
      });

      await adapter.registerOperator(
        operator({
          valueKind: AUTOMATION_RULES_ENGINE_VALUE_KIND.LIST,
          valueTypes: ['OPTIONS'],
        }),
      );

      expect(updateOperatorService.main).toHaveBeenCalledTimes(1);
      expect(updateOperatorService.main.mock.calls[0][0]).toEqual({
        id: 'o1',
        valueKind: 'LIST',
        valueTypes: ['OPTIONS'],
      });
    });

    it('rejects an empty code and a second registration of the same code before any write', async () => {
      await expect(adapter.registerOperator(operator({ code: '' }))).rejects.toThrow(/empty/);
      expect(findOperatorService.main).not.toHaveBeenCalled();

      await adapter.registerOperator(operator());
      vi.clearAllMocks();

      await expect(adapter.registerOperator(operator())).rejects.toThrow(/STARTS_WITH/);
      expect(findOperatorService.main).not.toHaveBeenCalled();
      expect(createOperatorService.main).not.toHaveBeenCalled();
    });
  });
});
