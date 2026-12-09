import { AutomationFindStateMachineCategoryByIdService } from '@app/automation/state-machine-category/index.js';
import {
  CoreGetLangsService,
  CoreI18nEmbeddedService,
  DRIZZLE_CONNECTION,
} from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindStateMachineStateByIdService } from '../find/automation-find-state-machine-state-by-id.service.js';
import { AutomationGetStateMachineStatesService } from '../get/automation-get-state-machine-states.service.js';
import { AutomationUpdateStateMachineStateByIdHandler } from './automation-update-state-machine-state-by-id.handler.js';
import { AutomationUpdateStateMachineStateByIdService } from './automation-update-state-machine-state-by-id.service.js';

/**
 * Guards of the state update-by-id handler (specs/state-machine: "Transition and state rows stay
 * inside one machine", "Minimum states are protected", "Exactly one initial state per machine").
 * The generated handler carries none of them and its `Obj.diffAtomic` delta is what keeps an
 * echoed, unchanged field from tripping them.
 */
describe('AutomationUpdateStateMachineStateByIdHandler', () => {
  const STATE_ID = '11111111-1111-4111-8111-111111111111';
  const PREVIOUS_INITIAL_ID = '22222222-2222-4222-8222-222222222222';
  const MACHINE_ID = '33333333-3333-4333-8333-333333333333';
  const OTHER_MACHINE_ID = '44444444-4444-4444-8444-444444444444';
  const CATEGORY_ID = '55555555-5555-4555-8555-555555555555';
  const OTHER_CATEGORY_ID = '66666666-6666-4666-8666-666666666666';

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const tx = { marker: 'FAKE_TX_HANDLE' };

  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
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

  const existingState = {
    id: STATE_ID,
    machineId: MACHINE_ID,
    categoryId: CATEGORY_ID,
    code: 'ERROR',
    nameI18n: { es: 'Error', en: 'Error' },
    color: '#ef4444',
    isInitial: false,
    isMinimum: false,
  };

  const FAILED = { es: 'Fallido' };
  const FAILED_DERIVED = { nameI18nSearchText: 'Fallido', translatedLocales: ['es'] };
  const START = { es: 'Inicio' };
  const START_DERIVED = { nameI18nSearchText: 'Inicio', translatedLocales: ['es'] };

  let handler: AutomationUpdateStateMachineStateByIdHandler;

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
    findByIdService.main.mockResolvedValue({ ...existingState });
    categoryFindByIdService.main.mockResolvedValue({
      id: OTHER_CATEGORY_ID,
      machineId: MACHINE_ID,
    });
    getService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationUpdateStateMachineStateByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: AutomationUpdateStateMachineStateByIdService, useValue: updateByIdService },
        { provide: AutomationFindStateMachineStateByIdService, useValue: findByIdService },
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

    handler = moduleRef.get(AutomationUpdateStateMachineStateByIdHandler);
  });

  it('throws NotFoundException when the state does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id: STATE_ID, nameI18n: { es: 'x' } }, undefined, handlerMeta),
    ).rejects.toThrow(NotFoundException);
  });

  describe('name', () => {
    it('recomputes the derived search text and locales when the name changes', async () => {
      await handler.main(
        { id: STATE_ID, nameI18n: { es: 'Fallido', en: 'Failed' } },
        undefined,
        handlerMeta,
      );

      expect(updateByIdService.main).toHaveBeenCalledWith(
        {
          id: STATE_ID,
          nameI18n: { es: 'Fallido', en: 'Failed' },
          nameI18nSearchText: 'Fallido Failed',
          translatedLocales: ['es', 'en'],
        },
        undefined,
        handlerMeta,
      );
    });

    it('rejects a locale that is not an active system language, and writes nothing', async () => {
      await expect(
        handler.main({ id: STATE_ID, nameI18n: { xx: 'Failed' } }, undefined, handlerMeta),
      ).rejects.toThrow(BadRequestException);

      expect(updateByIdService.main).not.toHaveBeenCalled();
    });
  });

  describe('category', () => {
    it('rejects a category of another machine (non-minimum state)', async () => {
      categoryFindByIdService.main.mockResolvedValue({
        id: OTHER_CATEGORY_ID,
        machineId: OTHER_MACHINE_ID,
      });

      const body = await bodyOf(
        handler.main({ id: STATE_ID, categoryId: OTHER_CATEGORY_ID }, undefined, handlerMeta),
      );

      expect(body).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.stateMachineCategoryForeign',
        params: { categoryId: OTHER_CATEGORY_ID, machineId: MACHINE_ID },
      });
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('accepts a category of the same machine on a non-minimum state', async () => {
      await handler.main({ id: STATE_ID, categoryId: OTHER_CATEGORY_ID }, undefined, handlerMeta);

      expect(updateByIdService.main).toHaveBeenCalledWith(
        { id: STATE_ID, categoryId: OTHER_CATEGORY_ID },
        undefined,
        handlerMeta,
      );
    });

    it('rejects a category change on a minimum state, even inside its own machine', async () => {
      findByIdService.main.mockResolvedValue({ ...existingState, isMinimum: true });

      const body = await bodyOf(
        handler.main({ id: STATE_ID, categoryId: OTHER_CATEGORY_ID }, undefined, handlerMeta),
      );

      expect(body).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.stateMachineMinimumCategoryImmutable',
        params: { code: 'ERROR' },
      });
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('accepts an echoed, unchanged category on a minimum state', async () => {
      findByIdService.main.mockResolvedValue({ ...existingState, isMinimum: true });

      await handler.main(
        { id: STATE_ID, categoryId: CATEGORY_ID, nameI18n: FAILED },
        undefined,
        handlerMeta,
      );

      expect(categoryFindByIdService.main).not.toHaveBeenCalled();
      expect(updateByIdService.main).toHaveBeenCalledWith(
        { id: STATE_ID, nameI18n: FAILED, ...FAILED_DERIVED },
        undefined,
        handlerMeta,
      );
    });

    it('accepts a name and color change on a minimum state', async () => {
      findByIdService.main.mockResolvedValue({ ...existingState, isMinimum: true });

      await handler.main(
        { id: STATE_ID, nameI18n: FAILED, color: '#000000' },
        undefined,
        handlerMeta,
      );

      expect(updateByIdService.main).toHaveBeenCalledWith(
        { id: STATE_ID, nameI18n: FAILED, color: '#000000', ...FAILED_DERIVED },
        undefined,
        handlerMeta,
      );
    });
  });

  describe('initial state', () => {
    it('clears the previous initial state and flags the new one inside ONE transaction', async () => {
      getService.main.mockResolvedValue([{ id: PREVIOUS_INITIAL_ID, isInitial: true }]);

      await handler.main({ id: STATE_ID, isInitial: true }, undefined, handlerMeta);

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(getService.main.mock.calls[0][0]).toEqual({
        where: { machineId: { eq: MACHINE_ID }, isInitial: { eq: true } },
      });

      const [unflagPayload, , unflagMeta] = updateByIdService.main.mock.calls[0];
      expect(unflagPayload).toEqual({ id: PREVIOUS_INITIAL_ID, isInitial: false });
      expect(unflagMeta.repositoryOptions.transaction).toBe(tx);

      const [flagPayload, , flagMeta] = updateByIdService.main.mock.calls[1];
      expect(flagPayload).toEqual({ id: STATE_ID, isInitial: true });
      expect(flagMeta.repositoryOptions.transaction).toBe(tx);
    });

    it('does not flag the new state when clearing the previous initial fails', async () => {
      getService.main.mockResolvedValue([{ id: PREVIOUS_INITIAL_ID, isInitial: true }]);
      updateByIdService.main.mockRejectedValueOnce(new Error('boom'));

      await expect(
        handler.main({ id: STATE_ID, isInitial: true }, undefined, handlerMeta),
      ).rejects.toThrow('boom');

      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('leaves the current initial state alone when an update echoes isInitial true', async () => {
      findByIdService.main.mockResolvedValue({ ...existingState, isInitial: true });

      await handler.main(
        { id: STATE_ID, isInitial: true, nameI18n: START },
        undefined,
        handlerMeta,
      );

      expect(db.transaction).not.toHaveBeenCalled();
      expect(getService.main).not.toHaveBeenCalled();
      expect(updateByIdService.main).toHaveBeenCalledWith(
        { id: STATE_ID, nameI18n: START, ...START_DERIVED },
        undefined,
        handlerMeta,
      );
    });

    it('rejects unflagging the current initial state', async () => {
      findByIdService.main.mockResolvedValue({ ...existingState, isInitial: true });

      const body = await bodyOf(
        handler.main({ id: STATE_ID, isInitial: false }, undefined, handlerMeta),
      );

      expect(body).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.stateMachineInitialCannotBeUnflagged',
        params: { code: 'ERROR' },
      });
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('accepts an echoed isInitial false on a state that is not the initial one', async () => {
      await handler.main(
        { id: STATE_ID, isInitial: false, nameI18n: FAILED },
        undefined,
        handlerMeta,
      );

      expect(updateByIdService.main).toHaveBeenCalledWith(
        { id: STATE_ID, nameI18n: FAILED, ...FAILED_DERIVED },
        undefined,
        handlerMeta,
      );
    });
  });
});
