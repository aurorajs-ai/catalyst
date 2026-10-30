import { AutomationFindStateMachineStateByIdService } from '@app/automation/state-machine-state/index.js';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindStateMachineTransitionByIdService } from '../find/automation-find-state-machine-transition-by-id.service.js';
import { AutomationCreateStateMachineTransitionHandler } from './automation-create-state-machine-transition.handler.js';
import { AutomationCreateStateMachineTransitionService } from './automation-create-state-machine-transition.service.js';

/**
 * Machine-consistency guard of the transition create handler (specs/state-machine: "Transition and
 * state rows stay inside one machine"). Uniqueness of the edge is a database index, not covered here.
 */
describe('AutomationCreateStateMachineTransitionHandler', () => {
  const TRANSITION_ID = '11111111-1111-4111-8111-111111111111';
  const MACHINE_ID = '22222222-2222-4222-8222-222222222222';
  const OTHER_MACHINE_ID = '33333333-3333-4333-8333-333333333333';
  const FROM_STATE_ID = '44444444-4444-4444-8444-444444444444';
  const TO_STATE_ID = '55555555-5555-4555-8555-555555555555';

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const stateFindByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  const payload = {
    id: TRANSITION_ID,
    machineId: MACHINE_ID,
    fromStateId: FROM_STATE_ID,
    toStateId: TO_STATE_ID,
    isAutomatic: false,
  };

  let handler: AutomationCreateStateMachineTransitionHandler;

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
    stateFindByIdService.main.mockImplementation(async (id: string) => ({
      id,
      machineId: MACHINE_ID,
    }));
    findByIdService.main.mockResolvedValue({ ...payload });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationCreateStateMachineTransitionHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: AutomationCreateStateMachineTransitionService, useValue: createService },
        { provide: AutomationFindStateMachineTransitionByIdService, useValue: findByIdService },
        { provide: AutomationFindStateMachineStateByIdService, useValue: stateFindByIdService },
      ],
    }).compile();

    handler = moduleRef.get(AutomationCreateStateMachineTransitionHandler);
  });

  it('creates a transition whose two states belong to the transition machine', async () => {
    await handler.main(payload, handlerMeta);

    expect(createService.main).toHaveBeenCalledWith(payload, handlerMeta);
  });

  it('rejects a from state of another machine with the FULL translated-error body', async () => {
    stateFindByIdService.main.mockImplementation(async (id: string) => ({
      id,
      machineId: id === FROM_STATE_ID ? OTHER_MACHINE_ID : MACHINE_ID,
    }));

    const body = await bodyOf(handler.main(payload, handlerMeta));

    expect(body).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.stateMachineTransitionStateForeign',
      params: { stateId: FROM_STATE_ID, machineId: MACHINE_ID },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a to state of another machine', async () => {
    stateFindByIdService.main.mockImplementation(async (id: string) => ({
      id,
      machineId: id === TO_STATE_ID ? OTHER_MACHINE_ID : MACHINE_ID,
    }));

    const body = await bodyOf(handler.main(payload, handlerMeta));

    expect(body).toMatchObject({
      translation: 'automation.error.stateMachineTransitionStateForeign',
      params: { stateId: TO_STATE_ID, machineId: MACHINE_ID },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a state that does not exist', async () => {
    stateFindByIdService.main.mockResolvedValue(null);

    await expect(handler.main(payload, handlerMeta)).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });
});
