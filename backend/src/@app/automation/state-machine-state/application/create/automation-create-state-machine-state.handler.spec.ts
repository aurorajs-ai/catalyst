import { AutomationFindStateMachineCategoryByIdService } from '@app/automation/state-machine-category/index.js';
import {
  CoreGetLangsService,
  CoreI18nEmbeddedService,
  DRIZZLE_CONNECTION,
} from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindStateMachineStateByIdService } from '../find/automation-find-state-machine-state-by-id.service.js';
import { AutomationGetStateMachineStatesService } from '../get/automation-get-state-machine-states.service.js';
import { AutomationUpdateStateMachineStateByIdService } from '../update/automation-update-state-machine-state-by-id.service.js';
import { AutomationCreateStateMachineStateHandler } from './automation-create-state-machine-state.handler.js';
import { AutomationCreateStateMachineStateService } from './automation-create-state-machine-state.service.js';

/**
 * Guards of the state create handler (specs/state-machine: "Transition and state rows stay inside
 * one machine" and "Exactly one initial state per machine"). The generated handler knows neither,
 * so a regen that drops the hand-written region makes a test here fail.
 */
describe('AutomationCreateStateMachineStateHandler', () => {
  const STATE_ID = '11111111-1111-4111-8111-111111111111';
  const PREVIOUS_INITIAL_ID = '22222222-2222-4222-8222-222222222222';
  const MACHINE_ID = '33333333-3333-4333-8333-333333333333';
  const OTHER_MACHINE_ID = '44444444-4444-4444-8444-444444444444';
  const CATEGORY_ID = '55555555-5555-4555-8555-555555555555';

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const tx = { marker: 'FAKE_TX_HANDLE' };

  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const getService = { main: vi.fn() };
  const categoryFindByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const langsService = {
    get: vi.fn(async () => [
      { iso6392: 'es', isActive: true },
      { iso6392: 'en', isActive: true },
    ]),
  };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)),
  };

  let handler: AutomationCreateStateMachineStateHandler;

  const payload = {
    id: STATE_ID,
    machineId: MACHINE_ID,
    categoryId: CATEGORY_ID,
    code: 'ON_HOLD',
    nameI18n: { es: 'En espera', en: 'On hold' },
    isInitial: false,
  };

  const derivedNameColumns = {
    nameI18nSearchText: 'En espera On hold',
    translatedLocales: ['es', 'en'],
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    categoryFindByIdService.main.mockResolvedValue({ id: CATEGORY_ID, machineId: MACHINE_ID });
    findByIdService.main.mockResolvedValue({ ...payload });
    getService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationCreateStateMachineStateHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: AutomationCreateStateMachineStateService, useValue: createService },
        { provide: AutomationFindStateMachineStateByIdService, useValue: findByIdService },
        { provide: AutomationUpdateStateMachineStateByIdService, useValue: updateByIdService },
        { provide: AutomationGetStateMachineStatesService, useValue: getService },
        {
          provide: AutomationFindStateMachineCategoryByIdService,
          useValue: categoryFindByIdService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        CoreI18nEmbeddedService,
        { provide: CoreGetLangsService, useValue: langsService },
      ],
    }).compile();

    handler = moduleRef.get(AutomationCreateStateMachineStateHandler);
  });

  it('rejects a category of another machine with the FULL translated-error body', async () => {
    categoryFindByIdService.main.mockResolvedValue({
      id: CATEGORY_ID,
      machineId: OTHER_MACHINE_ID,
    });

    const error = await handler.main(payload, handlerMeta).then(
      () => null,
      (thrown: unknown) => thrown as BadRequestException,
    );

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error?.getResponse()).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.stateMachineCategoryForeign',
      params: { categoryId: CATEGORY_ID, machineId: MACHINE_ID },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a name with a locale that is not an active system language, and writes nothing', async () => {
    await expect(
      handler.main({ ...payload, nameI18n: { es: 'En espera', xx: 'Hold' } }, handlerMeta),
    ).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a category that does not exist', async () => {
    categoryFindByIdService.main.mockResolvedValue(null);

    await expect(handler.main(payload, handlerMeta)).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('creates a non-initial state directly, with no transaction and no initial switch', async () => {
    await handler.main(payload, handlerMeta);

    expect(createService.main).toHaveBeenCalledWith(
      { ...payload, ...derivedNameColumns },
      handlerMeta,
    );
    expect(db.transaction).not.toHaveBeenCalled();
    expect(getService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('clears the previous initial state and creates the new one inside ONE transaction', async () => {
    getService.main.mockResolvedValue([{ id: PREVIOUS_INITIAL_ID, isInitial: true }]);

    await handler.main({ ...payload, isInitial: true }, handlerMeta);

    expect(db.transaction).toHaveBeenCalledTimes(1);

    // The previous initial state is looked up by machine + flag.
    expect(getService.main.mock.calls[0][0]).toEqual({
      where: { machineId: { eq: MACHINE_ID }, isInitial: { eq: true } },
    });

    // Both writes carry the transaction handle, not the bare connection.
    const [unflagPayload, , unflagMeta] = updateByIdService.main.mock.calls[0];
    expect(unflagPayload).toEqual({ id: PREVIOUS_INITIAL_ID, isInitial: false });
    expect(unflagMeta.repositoryOptions.transaction).toBe(tx);

    const [createPayload, createMeta] = createService.main.mock.calls[0];
    expect(createPayload).toMatchObject({ id: STATE_ID, isInitial: true, ...derivedNameColumns });
    expect(createMeta.repositoryOptions.transaction).toBe(tx);

    // Unflag first: a reject-only ordering would leave two initial states mid-write.
    expect(updateByIdService.main.mock.invocationCallOrder[0]).toBeLessThan(
      createService.main.mock.invocationCallOrder[0],
    );
  });

  it('does not create the state when clearing the previous initial fails', async () => {
    getService.main.mockResolvedValue([{ id: PREVIOUS_INITIAL_ID, isInitial: true }]);
    updateByIdService.main.mockRejectedValue(new Error('boom'));

    await expect(handler.main({ ...payload, isInitial: true }, handlerMeta)).rejects.toThrow(
      'boom',
    );

    expect(createService.main).not.toHaveBeenCalled();
  });
});
