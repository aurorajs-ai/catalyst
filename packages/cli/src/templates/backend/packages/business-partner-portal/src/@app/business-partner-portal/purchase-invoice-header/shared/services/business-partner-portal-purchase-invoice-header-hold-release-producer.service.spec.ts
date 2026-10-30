import { Logger } from '@nestjs/common';

import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService } from './business-partner-portal-purchase-invoice-header-hold-release-producer.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService', () => {
  const heldAt = new Date('2026-03-01T10:00:00.000Z');
  const queue = { add: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService;

  beforeEach(() => {
    vi.clearAllMocks();
    queue.add.mockResolvedValue(undefined);
    service = new BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService(
      queue as never,
    );
  });

  it('enqueues a delayed job of `days` days, keyed by invoice id and hold instant', async () => {
    await service.schedule({ invoiceId: 'invoice-1', days: 3, heldAt });

    expect(queue.add).toHaveBeenCalledWith(
      'release',
      { invoiceId: 'invoice-1' },
      { jobId: `invoice-1-${heldAt.getTime()}`, delay: 3 * 24 * 60 * 60 * 1000 },
    );
  });

  it('gives a later hold of the same invoice another jobId, so it is not deduplicated against an old job', async () => {
    await service.schedule({ invoiceId: 'invoice-1', days: 1, heldAt });
    await service.schedule({
      invoiceId: 'invoice-1',
      days: 1,
      heldAt: new Date(heldAt.getTime() + 1000),
    });

    const [first, second] = queue.add.mock.calls.map((call) => call[2].jobId);
    expect(first).not.toBe(second);
  });

  it('logs the failure with its context and does not throw: the invoice stays HELD and can be released by hand', async () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    queue.add.mockRejectedValue(new Error('redis went away'));

    await expect(
      service.schedule({ invoiceId: 'invoice-1', days: 3, heldAt }),
    ).resolves.toBeUndefined();

    expect(error).toHaveBeenCalledWith(expect.stringContaining('invoice-1'));
    expect(error).toHaveBeenCalledWith(expect.stringContaining('redis went away'));
    error.mockRestore();
  });
});
