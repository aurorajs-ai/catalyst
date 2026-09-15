import { BadRequestException } from '@nestjs/common';

import { BillerUpdateBillingRunsHandler } from './biller-update-billing-runs.handler';

describe('BillerUpdateBillingRunsHandler', () => {
  const updateService = { main: jest.fn() };
  const getService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerUpdateBillingRunsHandler {
    return new BillerUpdateBillingRunsHandler(
      eventEmitter as never,
      updateService as never,
      getService as never,
    );
  }

  beforeEach(() => {
    jest.resetAllMocks();
    getService.main.mockResolvedValue([]);
  });

  it('updates the matched batch and returns the refreshed rows, for a client-writable payload (just the id)', async () => {
    await buildHandler().main(
      { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' } as never,
      undefined,
      undefined,
      undefined,
    );

    expect(updateService.main).toHaveBeenCalledWith(
      { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
      undefined,
      undefined,
      undefined,
    );
    expect(getService.main).toHaveBeenCalled();
  });

  // T-86: same array-vs-object Sanitize distinction as biller-create-billing-runs.handler.spec.ts
  // — this handler's payload is a single filter object (not an array), so a single engine-only
  // field is enough to prove the rejection; the exhaustive per-field coverage lives in
  // biller-update-billing-run-by-id.handler.spec.ts.
  it('rejects an engine-only field in the bulk-update payload, and updates nothing', async () => {
    await expect(
      buildHandler().main({ failureReason: 'boom' } as never, undefined, undefined, undefined),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(updateService.main).not.toHaveBeenCalled();
  });
});
