import {
  AutomationCreateRulesEngineActionTypeService,
  AutomationGetRulesEngineActionTypesService,
} from '@app/automation/rules-engine-action-type/index.js';
import {
  AutomationCreateRulesEngineEntityService,
  AutomationFindRulesEngineEntityService,
} from '@app/automation/rules-engine-entity/index.js';
import {
  AutomationCreateRulesEngineFieldService,
  AutomationGetRulesEngineFieldsService,
} from '@app/automation/rules-engine-field/index.js';
import {
  AutomationCreateRulesEngineOperatorService,
  AutomationFindRulesEngineOperatorService,
} from '@app/automation/rules-engine-operator/index.js';
import { AutomationRulesEngineRegistryService } from '@app/automation/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import type {
  AutomationRulesEngineEntityDeclaration,
  AutomationRulesEngineOperatorDeclaration,
} from '../ports/index.js';
import { AutomationRulesEngineRegistrarAdapter } from './automation-rules-engine-registrar.adapter.js';

function declaration(
  overrides: Partial<AutomationRulesEngineEntityDeclaration> = {},
): AutomationRulesEngineEntityDeclaration {
  return {
    entityType: 'FixtureStatefulItem',
    label: 'Stateful items',
    fields: [
      { code: 'CODE', label: 'Code', resolve: () => 'A-1' },
      { code: 'CHANNEL', label: 'Channel', resolve: () => '1' },
    ],
    actions: [
      { code: 'RECORD_DESTINATIONS', label: 'Record destinations', execute: async () => {} },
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
  requiresValue: true,
  evaluate: () => true,
  ...overrides,
});

describe('AutomationRulesEngineRegistrarAdapter', () => {
  const tx = { marker: 'FAKE_TX_HANDLE' };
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
  const creates = [
    createEntityService,
    createFieldService,
    createActionTypeService,
    createOperatorService,
  ];

  let adapter: AutomationRulesEngineRegistrarAdapter;
  let registry: AutomationRulesEngineRegistryService;

  const writeCount = () =>
    creates.reduce((sum, service) => sum + service.main.mock.calls.length, 0);

  beforeEach(async () => {
    vi.clearAllMocks();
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
      ],
    }).compile();

    adapter = moduleRef.get(AutomationRulesEngineRegistrarAdapter);
    registry = moduleRef.get(AutomationRulesEngineRegistryService);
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
        expect.objectContaining({ entityId: entity.id, code: 'CODE', label: 'Code' }),
        expect.objectContaining({ entityId: entity.id, code: 'CHANNEL', label: 'Channel' }),
      ]);
      expect(createActionTypeService.main.mock.calls.map((c) => c[0])).toEqual([
        expect.objectContaining({
          entityId: entity.id,
          code: 'RECORD_DESTINATIONS',
          label: 'Record destinations',
        }),
        expect.objectContaining({ entityId: entity.id, code: 'FAIL', label: 'Fail' }),
      ]);
    });

    it('adds the MOVE_TO_STATE action type only when the declaration binds a state machine', async () => {
      await adapter.registerEntity(declaration());
      expect(createActionTypeService.main.mock.calls.map((c) => c[0].code)).toEqual([
        'RECORD_DESTINATIONS',
        'FAIL',
      ]);

      vi.clearAllMocks();
      findEntityService.main.mockResolvedValue(null);
      getFieldsService.main.mockResolvedValue([]);
      getActionTypesService.main.mockResolvedValue([]);

      await adapter.registerEntity(
        declaration({
          entityType: 'Bound',
          stateMachine: { readStateId: () => 's', writeStateId: async () => {} },
        }),
      );

      expect(createActionTypeService.main.mock.calls.map((c) => c[0].code)).toEqual([
        'RECORD_DESTINATIONS',
        'FAIL',
        'MOVE_TO_STATE',
      ]);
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
        { id: 'f1', code: 'CODE', label: 'Client label' },
        { id: 'f2', code: 'CHANNEL', label: 'Channel' },
      ]);
      getActionTypesService.main.mockResolvedValue([
        { id: 'a1', code: 'RECORD_DESTINATIONS', label: 'x' },
        { id: 'a2', code: 'FAIL', label: 'y' },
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
      getFieldsService.main.mockResolvedValue([{ id: 'f1', code: 'CODE', label: 'Code' }]);
      getActionTypesService.main.mockResolvedValue([{ id: 'a2', code: 'FAIL', label: 'Fail' }]);

      await adapter.registerEntity(declaration());

      expect(createEntityService.main).not.toHaveBeenCalled();
      expect(createFieldService.main.mock.calls.map((c) => c[0])).toEqual([
        expect.objectContaining({ entityId: 'entity-1', code: 'CHANNEL' }),
      ]);
      expect(createActionTypeService.main.mock.calls.map((c) => c[0])).toEqual([
        expect.objectContaining({ entityId: 'entity-1', code: 'RECORD_DESTINATIONS' }),
      ]);
    });

    it('keeps in the catalog a code the declaration no longer lists, creating nothing for it', async () => {
      findEntityService.main.mockResolvedValue(existingEntity);
      getFieldsService.main.mockResolvedValue([
        { id: 'f1', code: 'CODE', label: 'Code' },
        { id: 'f2', code: 'CHANNEL', label: 'Channel' },
        { id: 'f3', code: 'LEGACY', label: 'Legacy' },
      ]);
      getActionTypesService.main.mockResolvedValue([
        { id: 'a1', code: 'RECORD_DESTINATIONS', label: 'x' },
        { id: 'a2', code: 'FAIL', label: 'y' },
      ]);

      await expect(adapter.registerEntity(declaration())).resolves.toBeUndefined();

      expect(writeCount()).toBe(0);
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
    it('ensures the operator row with its requiresValue and fills the registry', async () => {
      const declared = operator({ requiresValue: false });

      await adapter.registerOperator(declared);

      expect(findOperatorService.main.mock.calls[0][0]).toEqual({
        where: { code: { eq: 'STARTS_WITH' } },
      });
      expect(createOperatorService.main).toHaveBeenCalledTimes(1);
      expect(createOperatorService.main.mock.calls[0][0]).toEqual({
        id: expect.any(String),
        code: 'STARTS_WITH',
        label: 'Starts with',
        requiresValue: false,
      });
      expect(registry.findOperator('STARTS_WITH')).toBe(declared);
    });

    it('creates nothing when the row exists, but still fills the registry', async () => {
      findOperatorService.main.mockResolvedValue({ id: 'o1', code: 'STARTS_WITH' });
      const declared = operator();

      await adapter.registerOperator(declared);

      expect(createOperatorService.main).not.toHaveBeenCalled();
      expect(registry.findOperator('STARTS_WITH')).toBe(declared);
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
