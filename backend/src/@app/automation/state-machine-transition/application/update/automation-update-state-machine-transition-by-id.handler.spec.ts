import { AutomationFindStateMachineStateByIdService } from '@app/automation/state-machine-state/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindStateMachineTransitionByIdService } from '../find/automation-find-state-machine-transition-by-id.service.js';
import { AutomationUpdateStateMachineTransitionByIdHandler } from './automation-update-state-machine-transition-by-id.handler.js';
import { AutomationUpdateStateMachineTransitionByIdService } from './automation-update-state-machine-transition-by-id.service.js';

/**
 * Machine-consistency guard of the transition update-by-id handler (specs/state-machine:
 * "Transition and state rows stay inside one machine"). The machine itself is `createOnly`, so the
 * guard compares a new from/to state against the PERSISTED transition's machine.
 */
describe('AutomationUpdateStateMachineTransitionByIdHandler', () => {
  const TRANSITION_ID = '11111111-1111-4111-8111-111111111111';
  const MACHINE_ID = '22222222-2222-4222-8222-222222222222';
  const OTHER_MACHINE_ID = '33333333-3333-4333-8333-333333333333';
  const FROM_STATE_ID = '44444444-4444-4444-8444-444444444444';
  const TO_STATE_ID = '55555555-5555-4555-8555-555555555555';
  const NEW_TO_STATE_ID = '66666666-6666-4666-8666-666666666666';

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const stateFindByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  const existingTransition = {
    id: TRANSITION_ID,
    machineId: MACHINE_ID,
    fromStateId: FROM_STATE_ID,
    toStateId: TO_STATE_ID,
    isAutomatic: false,
  };

  let handler: AutomationUpdateStateMachineTransitionByIdHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue({ ...existingTransition });
    stateFindByIdService.main.mockImplementation(async (id: string) => ({
      id,
      machineId: MACHINE_ID,
    }));

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationUpdateStateMachineTransitionByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: AutomationUpdateStateMachineTransitionByIdService, useValue: updateByIdService },
        { provide: AutomationFindStateMachineTransitionByIdService, useValue: findByIdService },
        { provide: AutomationFindStateMachineStateByIdService, useValue: stateFindByIdService },
      ],
    }).compile();

    handler = moduleRef.get(AutomationUpdateStateMachineTransitionByIdHandler);
  });

  it('throws NotFoundException when the transition does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id: TRANSITION_ID, isAutomatic: true }, undefined, handlerMeta),
    ).rejects.toThrow(NotFoundException);
  });

  it('accepts a new to state of the transition machine', async () => {
    await handler.main({ id: TRANSITION_ID, toStateId: NEW_TO_STATE_ID }, undefined, handlerMeta);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: TRANSITION_ID, toStateId: NEW_TO_STATE_ID },
      undefined,
      handlerMeta,
    );
  });

  it('rejects a new to state of another machine with the FULL translated-error body', async () => {
    stateFindByIdService.main.mockResolvedValue({
      id: NEW_TO_STATE_ID,
      machineId: OTHER_MACHINE_ID,
    });

    const error = await handler
      .main({ id: TRANSITION_ID, toStateId: NEW_TO_STATE_ID }, undefined, handlerMeta)
      .then(
        () => null,
        (thrown: unknown) => thrown as BadRequestException,
      );

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error?.getResponse()).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.stateMachineTransitionStateForeign',
      params: { stateId: NEW_TO_STATE_ID, machineId: MACHINE_ID },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects a new from state of another machine', async () => {
    const NEW_FROM_STATE_ID = '77777777-7777-4777-8777-777777777777';
    stateFindByIdService.main.mockResolvedValue({
      id: NEW_FROM_STATE_ID,
      machineId: OTHER_MACHINE_ID,
    });

    await expect(
      handler.main({ id: TRANSITION_ID, fromStateId: NEW_FROM_STATE_ID }, undefined, handlerMeta),
    ).rejects.toThrow(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('does not look the states up when the payload leaves them unchanged', async () => {
    await handler.main(
      {
        id: TRANSITION_ID,
        fromStateId: FROM_STATE_ID,
        toStateId: TO_STATE_ID,
        isAutomatic: true,
      },
      undefined,
      handlerMeta,
    );

    expect(stateFindByIdService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: TRANSITION_ID, isAutomatic: true },
      undefined,
      handlerMeta,
    );
  });
});
