import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/index.js';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService } from './business-partner-portal-purchase-invoice-header-hold-releaser.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from './business-partner-portal-purchase-invoice-header-state-mover.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService', () => {
  const INVOICE_ID = 'invoice-1';
  const BLOCKED_ID = 'state-blocked';
  const APPROVED_ID = 'state-approved';
  const account = { id: 'account-1' };
  const heldInvoice = {
    id: INVOICE_ID,
    stateId: BLOCKED_ID,
    legalEntityId: 'legal-entity-1',
    invoiceNumber: 'PINV-1',
    supplierLegalName: 'Acme',
    supplierTin: 'ES-B1',
    invoiceDate: '2026-03-01',
    totalAmount: 100,
    currencyCode: 'EUR',
  };
  const releasedInvoice = { ...heldInvoice, stateId: APPROVED_ID };

  const findByIdService = { main: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const stateMover = { main: vi.fn() };
  const noticeService = { notify: vi.fn() };
  const sequence: string[] = [];
  let service: BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService;

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence.length = 0;
    findByIdService.main.mockResolvedValue(heldInvoice);
    stateReader.findStateByCode.mockImplementation(
      async (_entityType: string, _field: string, code: string) => ({
        id: code === 'BLOCKED' ? BLOCKED_ID : APPROVED_ID,
        code,
      }),
    );
    stateMover.main.mockImplementation(async () => {
      sequence.push('move');
      return { invoice: releasedInvoice };
    });
    noticeService.notify.mockImplementation(async () => {
      sequence.push('notify');
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        { provide: BusinessPartnerPortalNoticeNotificationService, useValue: noticeService },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService);
  });

  describe('automatic release (the hold expired)', () => {
    it('moves a blocked invoice to APPROVED in AUTOMATIC mode with no account, clearing HELD in the same move, then emits HOLD_RELEASED', async () => {
      const result = await service.main({ invoiceId: INVOICE_ID, isAutomatic: true });

      expect(stateMover.main).toHaveBeenCalledWith({
        invoiceId: INVOICE_ID,
        toStateId: APPROVED_ID,
        isAutomatic: true,
        account: null,
        handlerMeta: undefined,
        issueChanges: { remove: ['HELD'] },
      });
      expect(noticeService.notify).toHaveBeenCalledWith({
        legalEntityId: 'legal-entity-1',
        noticeType: 'HOLD_RELEASED',
        invoice: {
          id: INVOICE_ID,
          invoiceNumber: 'PINV-1',
          supplierLegalName: 'Acme',
          supplierTin: 'ES-B1',
          invoiceDate: '2026-03-01',
          totalAmount: 100,
          currencyCode: 'EUR',
        },
      });
      expect(sequence).toEqual(['move', 'notify']);
      expect(result).toEqual({ isReleased: true, invoice: releasedInvoice });
    });

    it('does NOT release again an invoice that is no longer in BLOCKED (released by hand before the job fired): no move, no notice', async () => {
      findByIdService.main.mockResolvedValue(releasedInvoice);

      const result = await service.main({ invoiceId: INVOICE_ID, isAutomatic: true });

      expect(stateMover.main).not.toHaveBeenCalled();
      expect(noticeService.notify).not.toHaveBeenCalled();
      expect(result).toEqual({ isReleased: false, invoice: releasedInvoice });
    });

    it('skips an invoice that no longer exists', async () => {
      findByIdService.main.mockResolvedValue(null);

      const result = await service.main({ invoiceId: INVOICE_ID, isAutomatic: true });

      expect(stateMover.main).not.toHaveBeenCalled();
      expect(result).toEqual({ isReleased: false, invoice: null });
    });
  });

  describe('manual release', () => {
    it('moves a blocked invoice in MANUAL mode with the current account, clearing HELD in the same move, then emits HOLD_RELEASED', async () => {
      const handlerMeta = { currentAccount: account };

      const result = await service.main({
        invoiceId: INVOICE_ID,
        isAutomatic: false,
        account: account as never,
        handlerMeta: handlerMeta as never,
      });

      expect(stateMover.main).toHaveBeenCalledWith({
        invoiceId: INVOICE_ID,
        toStateId: APPROVED_ID,
        isAutomatic: false,
        account,
        handlerMeta,
        issueChanges: { remove: ['HELD'] },
      });
      expect(noticeService.notify).toHaveBeenCalledWith(
        expect.objectContaining({ noticeType: 'HOLD_RELEASED', legalEntityId: 'legal-entity-1' }),
      );
      expect(result.isReleased).toBe(true);
    });

    it('rejects an invoice that is not blocked with a 409 carrying statusCode and the translation key, and moves nothing', async () => {
      findByIdService.main.mockResolvedValue(releasedInvoice);

      const rejection = service.main({ invoiceId: INVOICE_ID, isAutomatic: false });

      await expect(rejection).rejects.toBeInstanceOf(ConflictException);
      await expect(rejection).rejects.toMatchObject({
        response: {
          statusCode: 409,
          error: 'Conflict',
          translation: 'business-partner-portal.error.purchaseInvoiceNotHeld',
        },
      });
      expect(stateMover.main).not.toHaveBeenCalled();
      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it('rejects an unknown invoice with a 404', async () => {
      findByIdService.main.mockResolvedValue(null);

      await expect(
        service.main({ invoiceId: INVOICE_ID, isAutomatic: false }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  it('emits no notice when the move fails: the invoice did not change', async () => {
    stateMover.main.mockRejectedValue(new Error('no edge'));

    await expect(service.main({ invoiceId: INVOICE_ID, isAutomatic: true })).rejects.toThrow(
      'no edge',
    );

    expect(noticeService.notify).not.toHaveBeenCalled();
  });

  it('emits no notice for an invoice without a legal entity: there is nobody to address', async () => {
    findByIdService.main.mockResolvedValue({ ...heldInvoice, legalEntityId: null });
    stateMover.main.mockResolvedValue({ invoice: { ...releasedInvoice, legalEntityId: null } });

    await service.main({ invoiceId: INVOICE_ID, isAutomatic: true });

    expect(stateMover.main).toHaveBeenCalledTimes(1);
    expect(noticeService.notify).not.toHaveBeenCalled();
  });

  it('fails when APPROVED is not configured', async () => {
    stateReader.findStateByCode.mockImplementation(
      async (_entityType: string, _field: string, code: string) =>
        code === 'BLOCKED' ? { id: BLOCKED_ID, code } : null,
    );

    await expect(service.main({ invoiceId: INVOICE_ID, isAutomatic: true })).rejects.toThrow(
      /APPROVED/,
    );
  });
});
