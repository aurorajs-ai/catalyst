import { AutomationCreateStateMachineHistoryService } from '@app/automation/state-machine-history/index.js';
import { AutomationFindStateMachineMachineService } from '@app/automation/state-machine-machine/index.js';
import { AutomationFindStateMachineStateService } from '@app/automation/state-machine-state/index.js';
import { AutomationFindStateMachineTransitionService } from '@app/automation/state-machine-transition/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  CoreGetFallbackLangService,
  CoreGetLangsService,
  CoreI18nEmbeddedService,
} from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AutomationStateMachineTransitionerAdapter } from './automation-state-machine-transitioner.adapter.js';

const ENTITY_TYPE = 'FixtureStatefulItem';
const FIELD = 'stateId';
const ITEM_ID = '11111111-1111-4111-8111-111111111111';
const MACHINE_ID = '22222222-2222-4222-8222-222222222222';
const INITIAL_ID = '33333333-3333-4333-8333-333333333333';
const ERROR_ID = '44444444-4444-4444-8444-444444444444';
const READY_ID = '55555555-5555-4555-8555-555555555555';
const ROLE_R = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ROLE_S = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ACCOUNT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

function makeAccount(roleIds: string[]): AuthenticatedAccount {
  return {
    id: ACCOUNT_ID,
    clientId: null,
    email: null,
    username: 'tester',
    isActive: true,
    scopes: [],
    dApplicationCodes: [],
    dPermissions: { all: [] },
    dTenants: [],
    dAncestorTenants: [],
    hasAddChildTenants: false,
    meta: null,
    roles: roleIds.map((id) => ({
      id,
      name: `role-${id}`,
      defaultRedirection: null,
      hasHiddenVerticalNavigation: null,
    })),
    tenants: [],
    user: null,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    impersonatedBy: null,
    audience: null,
  };
}

const stateRow = (id: string, code: string, isInitial: boolean) => ({
  id,
  machineId: MACHINE_ID,
  code,
  nameI18n: { es: `${code} nombre`, en: `${code} name` },
  translatedLocales: ['es', 'en'],
  color: '#123456',
  isInitial,
  category: { code: `${code}_CATEGORY` },
});

describe('AutomationStateMachineTransitionerAdapter', () => {
  const tx = { marker: 'CONSUMER_TX' };
  const options = { auditing: null, transaction: tx };

  const findMachineService = { main: vi.fn() };
  const findStateService = { main: vi.fn() };
  const findTransitionService = { main: vi.fn() };
  const createHistoryService = { main: vi.fn() };
  const fallbackLangService = { get: vi.fn() };

  let adapter: AutomationStateMachineTransitionerAdapter;

  const bodyOf = async (promise: Promise<unknown>) => {
    const error = await promise.then(
      () => null,
      (thrown: unknown) => thrown as BadRequestException,
    );
    expect(error).toBeInstanceOf(BadRequestException);
    return error?.getResponse();
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    fallbackLangService.get.mockResolvedValue({ iso6392: 'es' });
    findMachineService.main.mockResolvedValue({ id: MACHINE_ID, entityType: ENTITY_TYPE });
    findStateService.main.mockImplementation(async (query: { where: Record<string, unknown> }) => {
      if (query.where.isInitial) return stateRow(INITIAL_ID, 'RECEIVED', true);
      return stateRow(READY_ID, 'READY', false);
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationStateMachineTransitionerAdapter,
        { provide: AutomationFindStateMachineMachineService, useValue: findMachineService },
        { provide: AutomationFindStateMachineStateService, useValue: findStateService },
        { provide: AutomationFindStateMachineTransitionService, useValue: findTransitionService },
        { provide: AutomationCreateStateMachineHistoryService, useValue: createHistoryService },
        CoreI18nEmbeddedService,
        { provide: CoreGetLangsService, useValue: { get: vi.fn() } },
        { provide: CoreGetFallbackLangService, useValue: fallbackLangService },
      ],
    }).compile();

    adapter = moduleRef.get(AutomationStateMachineTransitionerAdapter);
  });

  describe('enter', () => {
    it('returns the initial state snapshot and writes a history row with an empty from state', async () => {
      const snapshot = await adapter.enter(
        ENTITY_TYPE,
        FIELD,
        ITEM_ID,
        makeAccount([ROLE_R]),
        options,
      );

      expect(snapshot).toEqual({
        id: INITIAL_ID,
        code: 'RECEIVED',
        nameI18n: { es: 'RECEIVED nombre', en: 'RECEIVED name' },
        color: '#123456',
        categoryCode: 'RECEIVED_CATEGORY',
        isInitial: true,
      });
      expect(findStateService.main.mock.calls[0][0]).toMatchObject({
        where: { machineId: { eq: MACHINE_ID }, isInitial: { eq: true } },
      });
      const [history, meta] = createHistoryService.main.mock.calls[0];
      expect(history).toMatchObject({
        machineId: MACHINE_ID,
        itemId: ITEM_ID,
        fromStateId: null,
        toStateId: INITIAL_ID,
        accountId: ACCOUNT_ID,
        isAutomatic: false,
      });
      expect(meta.repositoryOptions.transaction).toBe(tx);
    });

    it('records an entry with no account as automatic', async () => {
      await adapter.enter(ENTITY_TYPE, FIELD, ITEM_ID, null, options);

      expect(createHistoryService.main.mock.calls[0][0]).toMatchObject({
        accountId: null,
        isAutomatic: true,
      });
    });

    it('resolves the machine by entity type AND field', async () => {
      await adapter.enter(ENTITY_TYPE, FIELD, ITEM_ID, null, options);

      expect(findMachineService.main.mock.calls[0][0]).toEqual({
        where: { entityType: { eq: ENTITY_TYPE }, field: { eq: FIELD } },
      });
    });

    it('rejects when no machine is registered for the entity type, writing nothing', async () => {
      findMachineService.main.mockResolvedValue(null);

      const body = await bodyOf(adapter.enter(ENTITY_TYPE, FIELD, ITEM_ID, null, options));

      expect(body).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.stateMachineNotRegistered',
        params: { entityType: ENTITY_TYPE, field: FIELD },
      });
      expect(createHistoryService.main).not.toHaveBeenCalled();
    });

    it('rejects when the machine has no initial state, writing nothing', async () => {
      findStateService.main.mockResolvedValue(null);

      const body = await bodyOf(adapter.enter(ENTITY_TYPE, FIELD, ITEM_ID, null, options));

      expect(body).toMatchObject({
        translation: 'automation.error.stateMachineInitialStateMissing',
      });
      expect(createHistoryService.main).not.toHaveBeenCalled();
    });

    it('reads inside the consumer transaction too', async () => {
      await adapter.enter(ENTITY_TYPE, FIELD, ITEM_ID, null, options);

      expect(findMachineService.main.mock.calls[0][2].repositoryOptions.transaction).toBe(tx);
      expect(findStateService.main.mock.calls[0][2].repositoryOptions.transaction).toBe(tx);
    });
  });

  describe('transition', () => {
    const run = (isAutomatic: boolean, account: AuthenticatedAccount | null) =>
      adapter.transition(
        ENTITY_TYPE,
        FIELD,
        ITEM_ID,
        ERROR_ID,
        READY_ID,
        isAutomatic,
        account,
        options,
      );

    const transitionRow = (roleIds: string[], isAutomatic: boolean) => ({
      id: '66666666-6666-4666-8666-666666666666',
      machineId: MACHINE_ID,
      fromStateId: ERROR_ID,
      toStateId: READY_ID,
      isAutomatic,
      roles: roleIds.map((id) => ({ id })),
    });

    it('rejects when no machine is registered for the entity type', async () => {
      findMachineService.main.mockResolvedValue(null);

      const body = await bodyOf(run(true, null));

      expect(body).toMatchObject({ translation: 'automation.error.stateMachineNotRegistered' });
      expect(createHistoryService.main).not.toHaveBeenCalled();
    });

    const stateLookupIds = () =>
      findStateService.main.mock.calls.map(
        ([query]: [{ where: { id?: { eq: string } } }]) => query.where.id?.eq,
      );

    it.each([
      { isAutomatic: false, key: 'stateMachineManualTransitionNotFound' },
      { isAutomatic: true, key: 'stateMachineAutomaticTransitionNotFound' },
    ])(
      'rejects a missing $key edge with state names as params and writes no history',
      async ({ isAutomatic, key }) => {
        findTransitionService.main.mockResolvedValue(null);
        findStateService.main.mockImplementation(
          async ({ where }: { where: { id: { eq: string } } }) =>
            where.id.eq === ERROR_ID
              ? stateRow(ERROR_ID, 'ERROR', false)
              : stateRow(READY_ID, 'READY', false),
        );

        const body = await bodyOf(run(isAutomatic, makeAccount([ROLE_R])));

        expect(body).toMatchObject({
          statusCode: 400,
          translation: `automation.error.${key}`,
          params: {
            entityType: ENTITY_TYPE,
            fromStateName: 'ERROR nombre',
            toStateName: 'READY nombre',
          },
        });
        // The row is looked up by machine, edge and MODE, with its roles.
        expect(findTransitionService.main.mock.calls[0][0]).toEqual({
          where: {
            machineId: { eq: MACHINE_ID },
            fromStateId: { eq: ERROR_ID },
            toStateId: { eq: READY_ID },
            isAutomatic: { eq: isAutomatic },
          },
          relations: { roles: true },
        });
        expect(stateLookupIds()).toEqual([ERROR_ID, READY_ID]);
        expect(findStateService.main.mock.calls[0][2].repositoryOptions.transaction).toBe(tx);
        expect(createHistoryService.main).not.toHaveBeenCalled();
      },
    );

    it('names the states in the fallback language of the system', async () => {
      findTransitionService.main.mockResolvedValue(null);
      fallbackLangService.get.mockResolvedValue({ iso6392: 'en' });
      findStateService.main.mockImplementation(
        async ({ where }: { where: { id: { eq: string } } }) =>
          where.id.eq === ERROR_ID
            ? stateRow(ERROR_ID, 'ERROR', false)
            : stateRow(READY_ID, 'READY', false),
      );

      const body = await bodyOf(run(false, makeAccount([ROLE_R])));

      expect(body).toMatchObject({
        params: { fromStateName: 'ERROR name', toStateName: 'READY name' },
      });
    });

    it('uses the state code when the state has no name in any language', async () => {
      findTransitionService.main.mockResolvedValue(null);
      findStateService.main.mockImplementation(
        async ({ where }: { where: { id: { eq: string } } }) => ({
          ...stateRow(where.id.eq, where.id.eq === ERROR_ID ? 'ERROR' : 'READY', false),
          nameI18n: {},
          translatedLocales: [],
        }),
      );

      const body = await bodyOf(run(false, makeAccount([ROLE_R])));

      expect(body).toMatchObject({ params: { fromStateName: 'ERROR', toStateName: 'READY' } });
    });

    it('falls back to the state id when a state does not resolve to a row', async () => {
      findTransitionService.main.mockResolvedValue(null);
      findStateService.main.mockResolvedValue(null);

      const body = await bodyOf(run(false, makeAccount([ROLE_R])));

      expect(body).toMatchObject({
        translation: 'automation.error.stateMachineManualTransitionNotFound',
        params: { fromStateName: ERROR_ID, toStateName: READY_ID },
      });
    });

    it('does not look up the state names on the happy path beyond the target state', async () => {
      findTransitionService.main.mockResolvedValue(transitionRow([ROLE_R], false));

      await run(false, makeAccount([ROLE_R]));

      expect(stateLookupIds()).toEqual([READY_ID]);
    });

    it('rejects a manual transition when the account holds none of the authorized roles', async () => {
      findTransitionService.main.mockResolvedValue(transitionRow([ROLE_R], false));

      const body = await bodyOf(run(false, makeAccount([ROLE_S])));

      expect(body).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.stateMachineTransitionForbidden',
      });
      expect(createHistoryService.main).not.toHaveBeenCalled();
    });

    it('rejects a manual transition with no roles for EVERYONE (fail-closed)', async () => {
      findTransitionService.main.mockResolvedValue(transitionRow([], false));

      const body = await bodyOf(run(false, makeAccount([ROLE_R, ROLE_S])));

      expect(body).toMatchObject({
        translation: 'automation.error.stateMachineTransitionForbidden',
      });
      expect(createHistoryService.main).not.toHaveBeenCalled();
    });

    it('rejects a manual transition requested with no account', async () => {
      findTransitionService.main.mockResolvedValue(transitionRow([ROLE_R], false));

      const body = await bodyOf(run(false, null));

      expect(body).toMatchObject({
        translation: 'automation.error.stateMachineTransitionForbidden',
      });
      expect(createHistoryService.main).not.toHaveBeenCalled();
    });

    it('accepts a manual transition when the account holds one of the roles and records the account', async () => {
      findTransitionService.main.mockResolvedValue(transitionRow([ROLE_R, ROLE_S], false));

      const snapshot = await run(false, makeAccount([ROLE_S]));

      expect(snapshot).toMatchObject({
        id: READY_ID,
        code: 'READY',
        categoryCode: 'READY_CATEGORY',
      });
      expect(createHistoryService.main).toHaveBeenCalledTimes(1);
      expect(createHistoryService.main.mock.calls[0][0]).toMatchObject({
        machineId: MACHINE_ID,
        itemId: ITEM_ID,
        fromStateId: ERROR_ID,
        toStateId: READY_ID,
        accountId: ACCOUNT_ID,
        isAutomatic: false,
      });
    });

    it('runs an automatic transition ignoring roles and records no account', async () => {
      findTransitionService.main.mockResolvedValue(transitionRow([], true));

      await run(true, makeAccount([ROLE_R]));

      expect(createHistoryService.main.mock.calls[0][0]).toMatchObject({
        accountId: null,
        isAutomatic: true,
      });
    });

    it('carries the consumer transaction on the transition lookup and the history write', async () => {
      findTransitionService.main.mockResolvedValue(transitionRow([ROLE_R], false));

      await run(false, makeAccount([ROLE_R]));

      expect(findTransitionService.main.mock.calls[0][2].repositoryOptions.transaction).toBe(tx);
      expect(createHistoryService.main.mock.calls[0][1].repositoryOptions.transaction).toBe(tx);
    });
  });

  describe('two machines on the same entity type, one per field', () => {
    const MACHINE_A = 'aaaa0000-0000-4000-8000-00000000000a';
    const MACHINE_B = 'bbbb0000-0000-4000-8000-00000000000b';
    const edge = (machineId: string) => ({
      id: `edge-${machineId}`,
      machineId,
      fromStateId: ERROR_ID,
      toStateId: READY_ID,
      isAutomatic: true,
      roles: [],
    });

    beforeEach(() => {
      const machines = [
        { id: MACHINE_A, entityType: ENTITY_TYPE, field: 'stateId' },
        { id: MACHINE_B, entityType: ENTITY_TYPE, field: 'reviewStateId' },
      ];
      // Resolves like the real service: every condition of the query must hold.
      findMachineService.main.mockImplementation(
        async (query: { where: { entityType: { eq: string }; field: { eq: string } } }) =>
          machines.find(
            (machine) =>
              machine.entityType === query.where.entityType.eq &&
              machine.field === query.where.field.eq,
          ) ?? null,
      );
      // Only machine B owns the edge: a lookup that leaked across machines would find it for A.
      findTransitionService.main.mockImplementation(
        async (query: { where: { machineId: { eq: string } } }) =>
          query.where.machineId.eq === MACHINE_B ? edge(MACHINE_B) : null,
      );
    });

    it('records the transition in the machine of the requested field and leaves the other untouched', async () => {
      await adapter.transition(
        ENTITY_TYPE,
        'reviewStateId',
        ITEM_ID,
        ERROR_ID,
        READY_ID,
        true,
        null,
        options,
      );

      expect(createHistoryService.main).toHaveBeenCalledTimes(1);
      expect(createHistoryService.main.mock.calls[0][0]).toMatchObject({ machineId: MACHINE_B });
      expect(findTransitionService.main.mock.calls[0][0].where.machineId).toEqual({
        eq: MACHINE_B,
      });
    });

    it('does not borrow the edge of the sibling machine when the field has none', async () => {
      const body = await bodyOf(
        adapter.transition(
          ENTITY_TYPE,
          'stateId',
          ITEM_ID,
          ERROR_ID,
          READY_ID,
          true,
          null,
          options,
        ),
      );

      expect(body).toMatchObject({
        translation: 'automation.error.stateMachineAutomaticTransitionNotFound',
      });
      expect(createHistoryService.main).not.toHaveBeenCalled();
    });

    it('enters an item in the initial state of the machine of the requested field only', async () => {
      await adapter.enter(ENTITY_TYPE, 'reviewStateId', ITEM_ID, null, options);

      expect(findStateService.main.mock.calls[0][0].where.machineId).toEqual({ eq: MACHINE_B });
      expect(createHistoryService.main.mock.calls[0][0]).toMatchObject({ machineId: MACHINE_B });
    });

    it('rejects a field with no machine on that entity type', async () => {
      const body = await bodyOf(adapter.enter(ENTITY_TYPE, 'ghostId', ITEM_ID, null, options));

      expect(body).toMatchObject({
        translation: 'automation.error.stateMachineNotRegistered',
        params: { entityType: ENTITY_TYPE, field: 'ghostId' },
      });
    });
  });
});
