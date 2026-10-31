import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE } from '@config/bullmq/index.js';
import { getQueueToken } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService } from './business-partner-portal-purchase-invoice-archive-notice-guard.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService', () => {
  const redis = { defineCommand: vi.fn(), runCommand: vi.fn(), del: vi.fn() };
  const queue = { getBackend: () => ({ client: Promise.resolve(redis) }) };
  let service: BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    redis.runCommand.mockResolvedValue(1);
    redis.del.mockResolvedValue(1);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService,
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE),
          useValue: queue,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService);
  });

  describe('tryAcquire', () => {
    it('sets the key of the legal entity atomically (SET NX EX) with a 24 h expiry', async () => {
      await service.tryAcquire('le-1');

      expect(redis.defineCommand).toHaveBeenCalledTimes(1);
      const [name, definition] = redis.defineCommand.mock.calls[0]!;
      expect(definition.numberOfKeys).toBe(1);
      expect(definition.lua).toMatch(/SET.*KEYS\[1\].*NX.*EX.*ARGV\[1\]/);
      expect(redis.runCommand).toHaveBeenCalledWith(name, [
        'bpp:archive-config-notice:le-1',
        86400,
      ]);
    });

    it('registers the command once per connection', async () => {
      await service.tryAcquire('le-1');
      await service.tryAcquire('le-2');

      expect(redis.defineCommand).toHaveBeenCalledTimes(1);
      expect(redis.runCommand).toHaveBeenCalledTimes(2);
    });

    it('answers true when the key was set: the notice may be sent', async () => {
      await expect(service.tryAcquire('le-1')).resolves.toBe(true);
    });

    it('answers false when the key already existed: the notice was sent within 24 h', async () => {
      redis.runCommand.mockResolvedValue(0);

      await expect(service.tryAcquire('le-1')).resolves.toBe(false);
    });

    it('fails open, and logs, when Redis fails: a notice sent twice beats a notice never sent', async () => {
      redis.runCommand.mockRejectedValue(new Error('redis down'));

      await expect(service.tryAcquire('le-1')).resolves.toBe(true);
      expect(Logger.prototype.error).toHaveBeenCalledTimes(1);
    });
  });

  describe('release', () => {
    it('deletes the key of the legal entity', async () => {
      await service.release('le-1');

      expect(redis.del).toHaveBeenCalledWith('bpp:archive-config-notice:le-1');
    });

    it('logs and never throws when Redis fails', async () => {
      redis.del.mockRejectedValue(new Error('redis down'));

      await expect(service.release('le-1')).resolves.toBeUndefined();
      expect(Logger.prototype.error).toHaveBeenCalledTimes(1);
    });
  });
});
