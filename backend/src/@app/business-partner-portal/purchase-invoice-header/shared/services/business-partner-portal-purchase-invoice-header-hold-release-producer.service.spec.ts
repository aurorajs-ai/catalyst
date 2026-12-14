import { RequestContext, RequestContextNotOpenError } from '@aurorajs.dev/core-back';
import { Logger } from '@nestjs/common';

import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService } from './business-partner-portal-purchase-invoice-header-hold-release-producer.service.js';

const inContext = <T>(fn: () => T): T =>
  RequestContext.run(
    {
      correlationId: 'corr-producer',
      actor: { kind: 'account', id: 'account-producer' },
      impersonatedBy: null,
      tenants: ['tenant-producer'],
    },
    fn,
  );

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
    await inContext(() => service.schedule({ invoiceId: 'invoice-1', days: 3, heldAt }));

    expect(queue.add).toHaveBeenCalledWith(
      'release',
      { invoiceId: 'invoice-1', __requestContext: expect.any(Object) },
      { jobId: `invoice-1-${heldAt.getTime()}`, delay: 3 * 24 * 60 * 60 * 1000 },
    );
  });

  it('gives a later hold of the same invoice another jobId, so it is not deduplicated against an old job', async () => {
    await inContext(() => service.schedule({ invoiceId: 'invoice-1', days: 1, heldAt }));
    await inContext(() =>
      service.schedule({
        invoiceId: 'invoice-1',
        days: 1,
        heldAt: new Date(heldAt.getTime() + 1000),
      }),
    );

    const [first, second] = queue.add.mock.calls.map((call) => call[2].jobId);
    expect(first).not.toBe(second);
  });

  it('logs the failure with its context and does not throw: the invoice stays HELD and can be released by hand', async () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    queue.add.mockRejectedValue(new Error('redis went away'));

    await expect(
      inContext(() => service.schedule({ invoiceId: 'invoice-1', days: 3, heldAt })),
    ).resolves.toBeUndefined();

    expect(error).toHaveBeenCalledWith(expect.stringContaining('invoice-1'));
    expect(error).toHaveBeenCalledWith(expect.stringContaining('redis went away'));
    error.mockRestore();
  });

  describe('request context envelope', () => {
    it('carries the producer context in the job data under __requestContext', async () => {
      await inContext(() => service.schedule({ invoiceId: 'inv-1', days: 3, heldAt }));

      expect(queue.add).toHaveBeenCalledTimes(1);
      expect(queue.add.mock.calls[0]![1]).toMatchObject({
        invoiceId: 'inv-1',
        __requestContext: {
          correlationId: 'corr-producer',
          actor: { kind: 'account', id: 'account-producer' },
          impersonatedBy: null,
          tenants: ['tenant-producer'],
        },
      });
    });

    it('throws outside a context and adds no job', async () => {
      await expect(service.schedule({ invoiceId: 'inv-1', days: 3, heldAt })).rejects.toThrow(
        RequestContextNotOpenError,
      );

      expect(queue.add).not.toHaveBeenCalled();
    });
  });
});
