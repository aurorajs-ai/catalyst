import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { AUTOMATION_STATE_MACHINE_TRANSITIONER } from '@bridges/automation/state-machine/index.js';
import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url/index.js';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { FixtureFindStatefulItemByIdService } from '../find/fixture-find-stateful-item-by-id.service.js';
import { FixtureUpdateStatefulItemByIdService } from '../update/fixture-update-stateful-item-by-id.service.js';
import { FixtureTransitionStatefulItemHandler } from './fixture-transition-stateful-item.handler.js';

describe('FixtureTransitionStatefulItemHandler', () => {
  const ITEM_ID = '11111111-1111-4111-8111-111111111111';
  const STORED_STATE_ID = '22222222-2222-4222-8222-222222222222';
  const TARGET_STATE_ID = '33333333-3333-4333-8333-333333333333';
  const tx = { marker: 'HANDLER_TX' };
  const account = { id: 'account-1', roles: [{ id: 'role-1' }] };

  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const transitioner = { enter: vi.fn(), transition: vi.fn() };
  const signedUrl = { signReadUrl: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)),
  };

  let handler: FixtureTransitionStatefulItemHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue({ id: ITEM_ID, code: 'A', stateId: STORED_STATE_ID });
    transitioner.transition.mockResolvedValue({ id: TARGET_STATE_ID, code: 'READY' });
    signedUrl.signReadUrl.mockImplementation((url: string) => `${url}?signature=abc`);

    const moduleRef = await Test.createTestingModule({
      providers: [
        FixtureTransitionStatefulItemHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: FixtureFindStatefulItemByIdService, useValue: findByIdService },
        { provide: FixtureUpdateStatefulItemByIdService, useValue: updateByIdService },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
        { provide: STORAGE_ACCOUNT_SIGNED_URL, useValue: signedUrl },
      ],
    }).compile();

    handler = moduleRef.get(FixtureTransitionStatefulItemHandler);
  });

  it('passes the STORED state as from, the current account and the transaction to the port', async () => {
    await handler.main({ id: ITEM_ID, toStateId: TARGET_STATE_ID }, {
      currentAccount: account,
    } as never);

    const [entityType, field, itemId, fromStateId, toStateId, isAutomatic, passedAccount, options] =
      transitioner.transition.mock.calls[0];
    expect(entityType).toBe('FixtureStatefulItem');
    expect(field).toBe('stateId');
    expect(itemId).toBe(ITEM_ID);
    expect(fromStateId).toBe(STORED_STATE_ID);
    expect(toStateId).toBe(TARGET_STATE_ID);
    expect(isAutomatic).toBe(false);
    expect(passedAccount).toBe(account);
    expect(options.transaction).toBe(tx);
  });

  it('writes the new stateId, in the same transaction, only after the port accepts', async () => {
    await handler.main({ id: ITEM_ID, toStateId: TARGET_STATE_ID }, {
      currentAccount: account,
    } as never);

    const [persisted, , meta] = updateByIdService.main.mock.calls[0];
    expect(persisted).toEqual({ id: ITEM_ID, stateId: TARGET_STATE_ID });
    expect(meta.repositoryOptions.transaction).toBe(tx);
    expect(transitioner.transition.mock.invocationCallOrder[0]).toBeLessThan(
      updateByIdService.main.mock.invocationCallOrder[0],
    );
  });

  it('leaves the item untouched when the port rejects', async () => {
    transitioner.transition.mockRejectedValue(new Error('rejected by the machine'));

    await expect(
      handler.main({ id: ITEM_ID, toStateId: TARGET_STATE_ID }, {
        currentAccount: account,
      } as never),
    ).rejects.toThrow('rejected by the machine');

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('requests an automatic transition only through the trailing in-process argument, with no account of its own', async () => {
    await handler.main({ id: ITEM_ID, toStateId: TARGET_STATE_ID }, {}, { isAutomatic: true });

    const call = transitioner.transition.mock.calls[0];
    expect(call[5]).toBe(true);
    expect(call[6]).toBeNull();
  });

  it('ignores an isAutomatic smuggled into the payload: the role-checked manual mode runs', async () => {
    // A REST caller controls the whole body (no global ValidationPipe): honoring the payload key
    // would let it run automatic edges, which skip the role check.
    await handler.main(
      { id: ITEM_ID, toStateId: TARGET_STATE_ID, isAutomatic: true } as never,
      { currentAccount: account } as never,
    );

    const call = transitioner.transition.mock.calls[0];
    expect(call[5]).toBe(false);
    expect(call[6]).toBe(account);
  });

  it('throws NotFoundException when the item does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main({ id: ITEM_ID, toStateId: TARGET_STATE_ID })).rejects.toThrow(
      NotFoundException,
    );
    expect(transitioner.transition).not.toHaveBeenCalled();
  });

  it('returns the item with a signed photo url, never the stored reference', async () => {
    findByIdService.main.mockResolvedValue({
      id: ITEM_ID,
      stateId: TARGET_STATE_ID,
      photo: { id: 'file-1', url: '/storage/private/file-1.jpg' },
    });

    const result = await handler.main({ id: ITEM_ID, toStateId: TARGET_STATE_ID });

    expect(result.photo.url).toBe('/storage/private/file-1.jpg?signature=abc');
  });
});
