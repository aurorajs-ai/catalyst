import { BadRequestException } from '@nestjs/common';

import { BillerCreateBillingRunsHandler } from './biller-create-billing-runs.handler';

describe('BillerCreateBillingRunsHandler', () => {
  const createService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerCreateBillingRunsHandler {
    return new BillerCreateBillingRunsHandler(eventEmitter as never, createService as never);
  }

  const RUN_1 = '11111111-1111-4111-8111-111111111111';
  const RUN_2 = '22222222-2222-4222-8222-222222222222';

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('persists the batch of client-writable payloads (just the id per row) and returns true', async () => {
    const result = await buildHandler().main([{ id: RUN_1 }, { id: RUN_2 }] as never);

    expect(createService.main).toHaveBeenCalledWith([{ id: RUN_1 }, { id: RUN_2 }], undefined);
    expect(result).toBe(true);
  });

  // T-86: `@Sanitize` takes a distinct code path for an array payload (sanitizes each element —
  // see sanitize.decorator.js), so the bulk-create path needs its own readOnly proof: one
  // representative engine-only field is enough here, the exhaustive per-field coverage lives in
  // biller-create-billing-run.handler.spec.ts.
  it('rejects an engine-only field on ANY row of the batch, and creates nothing', async () => {
    await expect(
      buildHandler().main([{ id: RUN_1 }, { id: RUN_2, failureReason: 'boom' }] as never),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });
});
