import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { AUTOMATION_STATE_MACHINE_TRANSITIONER } from '@bridges/automation/state-machine/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { FixtureFindStatefulItemByIdService } from '../find/fixture-find-stateful-item-by-id.service.js';
import { FixtureCreateStatefulItemHandler } from './fixture-create-stateful-item.handler.js';
import { FixtureCreateStatefulItemService } from './fixture-create-stateful-item.service.js';

describe('FixtureCreateStatefulItemHandler', () => {
  const ITEM_ID = '11111111-1111-4111-8111-111111111111';
  const INITIAL_STATE_ID = '22222222-2222-4222-8222-222222222222';
  const tx = { marker: 'HANDLER_TX' };

  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const transitioner = { enter: vi.fn(), transition: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)),
  };

  let handler: FixtureCreateStatefulItemHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    transitioner.enter.mockResolvedValue({ id: INITIAL_STATE_ID, code: 'RECEIVED' });
    findByIdService.main.mockResolvedValue({ id: ITEM_ID, code: 'A', stateId: INITIAL_STATE_ID });

    const moduleRef = await Test.createTestingModule({
      providers: [
        FixtureCreateStatefulItemHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: FixtureCreateStatefulItemService, useValue: createService },
        { provide: FixtureFindStatefulItemByIdService, useValue: findByIdService },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
      ],
    }).compile();

    handler = moduleRef.get(FixtureCreateStatefulItemHandler);
  });

  it('enters the machine and persists the returned initial state as stateId, in one transaction', async () => {
    const result = await handler.main({ id: ITEM_ID, code: 'A' }, { timezone: 'UTC' });

    expect(db.transaction).toHaveBeenCalledTimes(1);

    const [entityType, field, itemId, account, options] = transitioner.enter.mock.calls[0];
    expect(entityType).toBe('FixtureStatefulItem');
    expect(field).toBe('stateId');
    expect(itemId).toBe(ITEM_ID);
    expect(account).toBeNull();
    expect(options.transaction).toBe(tx);

    const [persisted, meta] = createService.main.mock.calls[0];
    expect(persisted).toEqual({ id: ITEM_ID, code: 'A', stateId: INITIAL_STATE_ID });
    expect(meta.repositoryOptions.transaction).toBe(tx);

    expect(result).toMatchObject({ id: ITEM_ID, stateId: INITIAL_STATE_ID });
  });

  it('enters BEFORE writing the item, so a rejected entry leaves no row', async () => {
    transitioner.enter.mockRejectedValue(new Error('not registered'));

    await expect(handler.main({ id: ITEM_ID, code: 'A' })).rejects.toThrow('not registered');

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('forwards the current account to the entry, so the history records who created the item', async () => {
    const account = { id: 'account-1', roles: [] };

    await handler.main({ id: ITEM_ID, code: 'A' }, { currentAccount: account } as never);

    expect(transitioner.enter.mock.calls[0][3]).toBe(account);
  });
});
