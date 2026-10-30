import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindStateMachineStateByIdService } from '../find/automation-find-state-machine-state-by-id.service.js';
import { AutomationDeleteStateMachineStateByIdHandler } from './automation-delete-state-machine-state-by-id.handler.js';
import { AutomationDeleteStateMachineStateByIdService } from './automation-delete-state-machine-state-by-id.service.js';

/**
 * Guards of the state delete-by-id handler (specs/state-machine: "Minimum states are protected"
 * and "Exactly one initial state per machine"). Deletes are physical, so a rejected delete must
 * leave the row untouched.
 */
describe('AutomationDeleteStateMachineStateByIdHandler', () => {
  const STATE_ID = '11111111-1111-4111-8111-111111111111';
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  const deleteByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  const plainState = { id: STATE_ID, code: 'ON_HOLD', isInitial: false, isMinimum: false };

  let handler: AutomationDeleteStateMachineStateByIdHandler;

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
    findByIdService.main.mockResolvedValue({ ...plainState });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationDeleteStateMachineStateByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: AutomationDeleteStateMachineStateByIdService, useValue: deleteByIdService },
        { provide: AutomationFindStateMachineStateByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(AutomationDeleteStateMachineStateByIdHandler);
  });

  it('throws NotFoundException when the state does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main(STATE_ID, undefined, handlerMeta)).rejects.toThrow(NotFoundException);
  });

  it('rejects deleting a minimum state and leaves it in place', async () => {
    findByIdService.main.mockResolvedValue({ ...plainState, code: 'ERROR', isMinimum: true });

    const body = await bodyOf(handler.main(STATE_ID, undefined, handlerMeta));

    expect(body).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.stateMachineMinimumNotDeletable',
      params: { code: 'ERROR' },
    });
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects deleting the initial state and leaves it in place', async () => {
    findByIdService.main.mockResolvedValue({ ...plainState, code: 'RECEIVED', isInitial: true });

    const body = await bodyOf(handler.main(STATE_ID, undefined, handlerMeta));

    expect(body).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.stateMachineInitialNotDeletable',
      params: { code: 'RECEIVED' },
    });
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('deletes a plain state and returns it', async () => {
    const result = await handler.main(STATE_ID, undefined, handlerMeta);

    expect(deleteByIdService.main).toHaveBeenCalledWith(STATE_ID, undefined, handlerMeta);
    expect(result).toMatchObject({ id: STATE_ID, code: 'ON_HOLD' });
  });
});
