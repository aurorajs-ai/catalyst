import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceHeadersService } from '@app/business-partner-portal/purchase-invoice-header/application/get/business-partner-portal-get-purchase-invoice-headers.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive-notice-guard.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveProducerService } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive-producer.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { Logger, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler } from './business-partner-portal-test-archive-connection-legal-entity.handler.js';

const LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const handlerMeta = { timezone: 'UTC' };

describe('BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler', () => {
  const findByIdService = { main: vi.fn() };
  const getInvoicesService = { main: vi.fn() };
  const producer = { enqueue: vi.fn() };
  const noticeGuard = { release: vi.fn() };
  const archiver = { isEnabled: true, archive: vi.fn(), testConnection: vi.fn() };
  let handler: BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue({ id: LEGAL_ENTITY_ID });
    getInvoicesService.main.mockResolvedValue([]);
    producer.enqueue.mockResolvedValue(undefined);
    noticeGuard.release.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler,
        { provide: BusinessPartnerPortalFindLegalEntityByIdService, useValue: findByIdService },
        { provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER, useValue: archiver },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoiceHeadersService,
          useValue: getInvoicesService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceArchiveProducerService,
          useValue: producer,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService,
          useValue: noticeGuard,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler);
  });

  it('tests the connection of the persisted legal entity and returns the answer of the port', async () => {
    archiver.testConnection.mockResolvedValue({ success: true });

    const result = await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never);

    expect(findByIdService.main).toHaveBeenCalledWith(LEGAL_ENTITY_ID, undefined, handlerMeta);
    expect(archiver.testConnection).toHaveBeenCalledWith(LEGAL_ENTITY_ID);
    expect(result).toEqual({ success: true });
  });

  it('returns a failure of the port as the answer of the test, not as an exception', async () => {
    archiver.testConnection.mockResolvedValue({ success: false, errorCode: 'INVALID_CREDENTIALS' });

    await expect(
      handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never),
    ).resolves.toEqual({
      success: false,
      errorCode: 'INVALID_CREDENTIALS',
    });
  });

  it('answers ARCHIVING_DISABLED when the installation archives nothing', async () => {
    archiver.testConnection.mockResolvedValue({ success: false, errorCode: 'ARCHIVING_DISABLED' });

    const result = await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never);

    expect(result.errorCode).toBe('ARCHIVING_DISABLED');
  });

  it('throws NotFound and never calls the port when the legal entity does not exist', async () => {
    findByIdService.main.mockResolvedValue(undefined);

    await expect(
      handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never),
    ).rejects.toThrow(NotFoundException);
    expect(archiver.testConnection).not.toHaveBeenCalled();
  });

  describe('when the connection works', () => {
    const invoice = (id: string, category: string) => ({
      id,
      state: { code: 'X', category: { code: category } },
    });

    beforeEach(() => {
      archiver.testConnection.mockResolvedValue({ success: true });
    });

    it('reads the invoices of the legal entity with the category of their state', async () => {
      const constraint = { where: { tenantId: { eq: 't-1' } } };

      await handler.main({ id: LEGAL_ENTITY_ID }, constraint as never, handlerMeta as never);

      expect(getInvoicesService.main).toHaveBeenCalledWith(
        {
          where: { legalEntityId: { eq: LEGAL_ENTITY_ID } },
          relations: { state: { relations: { category: true } } },
        },
        constraint,
        handlerMeta,
      );
    });

    it('enqueues again every invoice of the SENT category, and only those', async () => {
      getInvoicesService.main.mockResolvedValue([
        invoice('inv-sent-1', 'SENT'),
        invoice('inv-review', 'REVIEW'),
        invoice('inv-archived', 'ARCHIVED'),
        invoice('inv-error', 'ERROR'),
        invoice('inv-sent-2', 'SENT'),
      ]);

      await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never);

      expect(producer.enqueue.mock.calls).toEqual([['inv-sent-1'], ['inv-sent-2']]);
    });

    it('releases the notice window of the legal entity, so a new failure notifies again', async () => {
      await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never);

      expect(noticeGuard.release).toHaveBeenCalledWith(LEGAL_ENTITY_ID);
    });

    it('still answers success when the invoices cannot be re-enqueued', async () => {
      vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      getInvoicesService.main.mockRejectedValue(new Error('database down'));

      await expect(
        handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never),
      ).resolves.toEqual({ success: true });
    });
  });

  describe('when the test fails', () => {
    it.each(['INVALID_CREDENTIALS', 'ARCHIVING_DISABLED', 'HOST_KEY_MISMATCH'])(
      'with %s it enqueues nothing and keeps the notice window',
      async (errorCode) => {
        archiver.testConnection.mockResolvedValue({ success: false, errorCode });

        await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never);

        expect(getInvoicesService.main).not.toHaveBeenCalled();
        expect(producer.enqueue).not.toHaveBeenCalled();
        expect(noticeGuard.release).not.toHaveBeenCalled();
      },
    );
  });
});
