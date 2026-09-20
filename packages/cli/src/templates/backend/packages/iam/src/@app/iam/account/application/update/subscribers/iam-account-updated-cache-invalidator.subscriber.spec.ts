import type { Mock } from 'vitest';
import type { IamAccount } from '@api/graphql.js';
import { IamAccountUpdatedCacheInvalidatorSubscriber } from './iam-account-updated-cache-invalidator.subscriber.js';

// The subscriber only ever reads `.id`; the event's real payload is a full IamAccount, but
// tests only need to prove id-extraction and per-id resilience — not field-schema fidelity.
const account = (id: string): IamAccount => ({ id }) as unknown as IamAccount;

describe('IamAccountUpdatedCacheInvalidatorSubscriber', () => {
  let invalidate: Mock;
  let subscriber: IamAccountUpdatedCacheInvalidatorSubscriber;

  beforeEach(() => {
    invalidate = vi.fn().mockResolvedValue(undefined);
    subscriber = new IamAccountUpdatedCacheInvalidatorSubscriber({ invalidate });
  });

  it('invalidates the cache for a single-account payload (iam-update-account-by-id shape)', async () => {
    await subscriber.onAccountUpdated({ payload: account('acc-1'), meta: {} });

    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith('acc-1');
  });

  it('invalidates the cache once per account for an array payload (iam-update-accounts bulk shape)', async () => {
    await subscriber.onAccountUpdated({
      payload: [account('acc-1'), account('acc-2')],
      meta: {},
    });

    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(invalidate).toHaveBeenCalledWith('acc-1');
    expect(invalidate).toHaveBeenCalledWith('acc-2');
  });

  it('skips an entry with a missing id and still processes the rest of the batch', async () => {
    await subscriber.onAccountUpdated({
      payload: [account('acc-1'), account(''), account('acc-3')],
      meta: {},
    });

    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(invalidate).toHaveBeenCalledWith('acc-1');
    expect(invalidate).toHaveBeenCalledWith('acc-3');
  });

  it('does not throw when invalidate() rejects for one account, and still attempts the others', async () => {
    invalidate.mockImplementation((id: string) =>
      id === 'acc-broken' ? Promise.reject(new Error('cache down')) : Promise.resolve(undefined),
    );

    await expect(
      subscriber.onAccountUpdated({
        payload: [account('acc-broken'), account('acc-ok')],
        meta: {},
      }),
    ).resolves.toBeUndefined();

    expect(invalidate).toHaveBeenCalledWith('acc-broken');
    expect(invalidate).toHaveBeenCalledWith('acc-ok');
  });
});
