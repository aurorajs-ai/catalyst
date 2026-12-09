import {
  AutomationCreateStateMachineCategoryService,
  AutomationGetStateMachineCategoriesService,
} from '@app/automation/state-machine-category/index.js';
import {
  AutomationCreateStateMachineMachineService,
  AutomationFindStateMachineMachineService,
} from '@app/automation/state-machine-machine/index.js';
import {
  AutomationCreateStateMachineStateService,
  AutomationGetStateMachineStatesService,
} from '@app/automation/state-machine-state/index.js';
import { AutomationCreateStateMachineTransitionService } from '@app/automation/state-machine-transition/index.js';
import {
  CoreGetLangsService,
  CoreI18nEmbeddedService,
  DRIZZLE_CONNECTION,
} from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import type { AutomationStateMachineDeclaration } from '../ports/index.js';
import { AutomationStateMachineRegistrarAdapter } from './automation-state-machine-registrar.adapter.js';

const ROLE_ID = '99999999-9999-4999-8999-999999999999';

function declaration(): AutomationStateMachineDeclaration {
  return {
    entityType: 'FixtureStatefulItem',
    field: 'stateId',
    label: 'Stateful items',
    categories: [
      { code: 'ENTRY', label: 'Entry', sort: 1 },
      { code: 'ERROR', label: 'Error', sort: 2 },
    ],
    minimumStates: [
      {
        code: 'RECEIVED',
        nameI18n: { es: 'Recibido', en: 'Received' },
        categoryCode: 'ENTRY',
        isInitial: true,
        color: '#111111',
      },
      { code: 'FAILED', nameI18n: { es: 'Fallido', en: 'Failed' }, categoryCode: 'ERROR' },
    ],
    initialConfiguration: {
      states: [
        { code: 'ON_HOLD', nameI18n: { es: 'En espera', en: 'On hold' }, categoryCode: 'ENTRY' },
      ],
      transitions: [
        { fromCode: 'FAILED', toCode: 'RECEIVED', isAutomatic: true },
        { fromCode: 'ON_HOLD', toCode: 'RECEIVED', isAutomatic: false, roleIds: [ROLE_ID] },
      ],
    },
  };
}

describe('AutomationStateMachineRegistrarAdapter', () => {
  const tx = { marker: 'FAKE_TX_HANDLE' };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)),
  };
  const findMachineService = { main: vi.fn() };
  const getCategoriesService = { main: vi.fn() };
  const getStatesService = { main: vi.fn() };
  const createMachineService = { main: vi.fn() };
  const createCategoryService = { main: vi.fn() };
  const createStateService = { main: vi.fn() };
  const createTransitionService = { main: vi.fn() };

  let adapter: AutomationStateMachineRegistrarAdapter;

  /** Every create service call, in the order the adapter made them. */
  const writes = () =>
    [
      ...createMachineService.main.mock.calls.map((call) => ({ kind: 'machine', call })),
      ...createCategoryService.main.mock.calls.map((call) => ({ kind: 'category', call })),
      ...createStateService.main.mock.calls.map((call) => ({ kind: 'state', call })),
      ...createTransitionService.main.mock.calls.map((call) => ({ kind: 'transition', call })),
    ].length;

  beforeEach(async () => {
    vi.clearAllMocks();
    findMachineService.main.mockResolvedValue(null);
    getCategoriesService.main.mockResolvedValue([]);
    getStatesService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationStateMachineRegistrarAdapter,
        CoreI18nEmbeddedService,
        { provide: CoreGetLangsService, useValue: { get: vi.fn() } },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AutomationFindStateMachineMachineService, useValue: findMachineService },
        { provide: AutomationGetStateMachineCategoriesService, useValue: getCategoriesService },
        { provide: AutomationGetStateMachineStatesService, useValue: getStatesService },
        { provide: AutomationCreateStateMachineMachineService, useValue: createMachineService },
        { provide: AutomationCreateStateMachineCategoryService, useValue: createCategoryService },
        { provide: AutomationCreateStateMachineStateService, useValue: createStateService },
        {
          provide: AutomationCreateStateMachineTransitionService,
          useValue: createTransitionService,
        },
      ],
    }).compile();

    adapter = moduleRef.get(AutomationStateMachineRegistrarAdapter);
  });

  describe('first boot (the machine does not exist)', () => {
    it('creates the machine, categories, minimum states and initial configuration in ONE transaction', async () => {
      await adapter.register(declaration());

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(createMachineService.main).toHaveBeenCalledTimes(1);
      expect(createCategoryService.main).toHaveBeenCalledTimes(2);
      expect(createStateService.main).toHaveBeenCalledTimes(3);
      expect(createTransitionService.main).toHaveBeenCalledTimes(2);

      // Every write joins the SAME transaction handle: a failure midway leaves the machine absent.
      for (const service of [
        createMachineService,
        createCategoryService,
        createStateService,
        createTransitionService,
      ]) {
        for (const call of service.main.mock.calls) {
          expect(call[1].repositoryOptions.transaction).toBe(tx);
        }
      }
    });

    it('wires the ids: categories point at the machine, states at machine and category, transitions at states', async () => {
      await adapter.register(declaration());

      const machine = createMachineService.main.mock.calls[0][0];
      expect(machine).toMatchObject({
        entityType: 'FixtureStatefulItem',
        field: 'stateId',
        label: 'Stateful items',
      });

      const categories = createCategoryService.main.mock.calls.map((call) => call[0]);
      expect(categories).toEqual([
        expect.objectContaining({ machineId: machine.id, code: 'ENTRY', label: 'Entry', sort: 1 }),
        expect.objectContaining({ machineId: machine.id, code: 'ERROR', label: 'Error', sort: 2 }),
      ]);
      const categoryIdByCode = Object.fromEntries(categories.map((c) => [c.code, c.id]));

      const states = createStateService.main.mock.calls.map((call) => call[0]);
      const byCode = Object.fromEntries(states.map((s) => [s.code, s]));
      expect(byCode.RECEIVED).toMatchObject({
        machineId: machine.id,
        categoryId: categoryIdByCode.ENTRY,
        isMinimum: true,
        isInitial: true,
        color: '#111111',
      });
      expect(byCode.FAILED).toMatchObject({
        categoryId: categoryIdByCode.ERROR,
        isMinimum: true,
        isInitial: false,
      });
      expect(byCode.ON_HOLD).toMatchObject({ isMinimum: false, isInitial: false });

      const transitions = createTransitionService.main.mock.calls.map((call) => call[0]);
      expect(transitions).toEqual([
        expect.objectContaining({
          machineId: machine.id,
          fromStateId: byCode.FAILED.id,
          toStateId: byCode.RECEIVED.id,
          isAutomatic: true,
        }),
        expect.objectContaining({
          fromStateId: byCode.ON_HOLD.id,
          toStateId: byCode.RECEIVED.id,
          isAutomatic: false,
          roleIds: [ROLE_ID],
        }),
      ]);
    });

    it('seeds every state with its per-locale name and the derived search text and locales', async () => {
      await adapter.register(declaration());

      const states = createStateService.main.mock.calls.map((call) => call[0]);
      const byCode = Object.fromEntries(states.map((s) => [s.code, s]));

      expect(byCode.RECEIVED).toMatchObject({
        nameI18n: { es: 'Recibido', en: 'Received' },
        nameI18nSearchText: 'Recibido Received',
        translatedLocales: ['es', 'en'],
      });
      expect(byCode.ON_HOLD).toMatchObject({
        nameI18n: { es: 'En espera', en: 'On hold' },
        nameI18nSearchText: 'En espera On hold',
        translatedLocales: ['es', 'en'],
      });
      // The legacy single-language field is gone from the write.
      for (const state of states) expect(state).not.toHaveProperty('name');
    });

    it('writes parents before children (machine, categories, states, transitions)', async () => {
      await adapter.register(declaration());

      const order = (service: { main: ReturnType<typeof vi.fn> }) =>
        service.main.mock.invocationCallOrder;

      expect(Math.max(...order(createMachineService))).toBeLessThan(
        Math.min(...order(createCategoryService)),
      );
      expect(Math.max(...order(createCategoryService))).toBeLessThan(
        Math.min(...order(createStateService)),
      );
      expect(Math.max(...order(createStateService))).toBeLessThan(
        Math.min(...order(createTransitionService)),
      );
    });
  });

  describe('machine identity (entityType + field)', () => {
    it('looks the machine up by entity type AND field', async () => {
      await adapter.register(declaration());

      expect(findMachineService.main.mock.calls[0][0]).toEqual({
        where: { entityType: { eq: 'FixtureStatefulItem' }, field: { eq: 'stateId' } },
      });
    });

    it('creates a second machine for the same entity type on another field', async () => {
      // The machine of `stateId` exists; the lookup for `reviewStateId` finds nothing.
      findMachineService.main.mockImplementation(
        async (query: { where: { field: { eq: string } } }) =>
          query.where.field.eq === 'stateId' ? { id: 'existing', field: 'stateId' } : null,
      );

      await adapter.register({ ...declaration(), field: 'reviewStateId' });

      expect(createMachineService.main).toHaveBeenCalledTimes(1);
      expect(createMachineService.main.mock.calls[0][0]).toMatchObject({
        entityType: 'FixtureStatefulItem',
        field: 'reviewStateId',
      });
    });
  });

  describe('later boot (the machine exists)', () => {
    const MACHINE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const existingCategories = [
      { id: 'c1', machineId: MACHINE_ID, code: 'ENTRY' },
      { id: 'c2', machineId: MACHINE_ID, code: 'ERROR' },
    ];
    const existingStates = [
      { id: 's1', machineId: MACHINE_ID, code: 'RECEIVED', isInitial: true },
      { id: 's2', machineId: MACHINE_ID, code: 'FAILED', isInitial: false },
    ];

    beforeEach(() => {
      findMachineService.main.mockResolvedValue({
        id: MACHINE_ID,
        entityType: 'FixtureStatefulItem',
        label: 'Client renamed this',
      });
      getCategoriesService.main.mockResolvedValue(existingCategories);
      getStatesService.main.mockResolvedValue(existingStates);
    });

    it('writes nothing when everything declared already exists, and does not reseed the client-deleted ON_HOLD', async () => {
      await adapter.register(declaration());

      expect(writes()).toBe(0);
    });

    it('creates a minimum state added to the declaration NOT initial, leaving the current initial alone', async () => {
      const changed = declaration();
      // The declaration now flags the NEW state as initial; the machine already has its initial.
      changed.minimumStates = [
        { code: 'RECEIVED', nameI18n: { es: 'Recibido', en: 'Received' }, categoryCode: 'ENTRY' },
        { code: 'FAILED', nameI18n: { es: 'Fallido', en: 'Failed' }, categoryCode: 'ERROR' },
        {
          code: 'ARCHIVED',
          nameI18n: { es: 'Archivado', en: 'Archived' },
          categoryCode: 'ENTRY',
          isInitial: true,
        },
      ];
      delete changed.initialConfiguration;

      await adapter.register(changed);

      expect(createStateService.main).toHaveBeenCalledTimes(1);
      expect(createStateService.main.mock.calls[0][0]).toMatchObject({
        machineId: MACHINE_ID,
        categoryId: 'c1',
        code: 'ARCHIVED',
        isMinimum: true,
        isInitial: false,
      });
      expect(createMachineService.main).not.toHaveBeenCalled();
      expect(createTransitionService.main).not.toHaveBeenCalled();
    });

    it('creates a category added to the declaration', async () => {
      const changed = declaration();
      changed.categories.push({ code: 'ARCHIVED', label: 'Archived' });
      changed.minimumStates.push({
        code: 'ARCHIVED',
        nameI18n: { es: 'Archivado', en: 'Archived' },
        categoryCode: 'ARCHIVED',
      });
      delete changed.initialConfiguration;

      await adapter.register(changed);

      expect(createCategoryService.main).toHaveBeenCalledTimes(1);
      const category = createCategoryService.main.mock.calls[0][0];
      expect(category).toMatchObject({ machineId: MACHINE_ID, code: 'ARCHIVED' });
      // The new state points at the category created in the same call.
      expect(createStateService.main.mock.calls[0][0]).toMatchObject({
        code: 'ARCHIVED',
        categoryId: category.id,
      });
    });
  });

  it('rejects an invalid declaration naming the machine and writes nothing', async () => {
    const invalid = declaration();
    invalid.initialConfiguration!.states[0].isInitial = true;

    await expect(adapter.register(invalid)).rejects.toThrow(/FixtureStatefulItem/);

    expect(db.transaction).not.toHaveBeenCalled();
    expect(findMachineService.main).not.toHaveBeenCalled();
    expect(writes()).toBe(0);
  });
});
