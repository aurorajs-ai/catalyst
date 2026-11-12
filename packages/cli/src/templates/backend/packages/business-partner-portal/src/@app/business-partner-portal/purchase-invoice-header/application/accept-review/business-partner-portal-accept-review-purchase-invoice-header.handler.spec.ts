import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { businessPartnerPortalReprocessChanges } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderHandler } from './business-partner-portal-accept-review-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderHandler', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const IN_REVIEW_STATE_ID = '22222222-2222-4222-8222-222222222222';
  const EXTRACTED_STATE_ID = '33333333-3333-4333-8333-333333333333';
  const ERROR_STATE_ID = '44444444-4444-4444-8444-444444444444';
  const SUPPLIER_ID = '55555555-5555-4555-8555-555555555555';
  const account = { id: 'account-1', roles: [{ id: 'role-1' }] };

  const acceptableInvoice = {
    id: INVOICE_ID,
    stateId: IN_REVIEW_STATE_ID,
    businessPartnerId: SUPPLIER_ID,
    issues: ['DOUBTFUL_DOCUMENT', 'TAX_ERROR'],
  };

  const movedInvoice = { id: INVOICE_ID, stateId: EXTRACTED_STATE_ID };

  const stateIds: Record<string, string> = {
    IN_REVIEW: IN_REVIEW_STATE_ID,
    EXTRACTED: EXTRACTED_STATE_ID,
    ERROR: ERROR_STATE_ID,
  };

  const findByIdService = { main: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const stateMover = { main: vi.fn() };

  let handler: BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderHandler;

  const accept = (meta: object = { currentAccount: account }) =>
    handler.main({ id: INVOICE_ID }, meta as never);

  const ACCEPTED_AT = '2026-11-12T10:15:00.000Z';

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(ACCEPTED_AT));
    findByIdService.main.mockResolvedValue(acceptableInvoice);
    stateReader.findStateByCode.mockImplementation(
      async (_entityType: string, _field: string, code: string) => ({
        id: stateIds[code],
        code,
      }),
    );
    stateMover.main.mockResolvedValue({ invoice: movedInvoice });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderHandler,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderHandler);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('moves an IN_REVIEW doubtful invoice with a supplier to EXTRACTED in MANUAL mode with the current account and the changes of every manual entry', async () => {
    const result = await accept();

    expect(result).toBe(movedInvoice);
    expect(stateMover.main).toHaveBeenCalledTimes(1);
    expect(stateMover.main).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceId: INVOICE_ID,
        toStateId: EXTRACTED_STATE_ID,
        isAutomatic: false,
        account,
        invoiceChanges: {
          ...businessPartnerPortalReprocessChanges().invoiceChanges,
          doubtAcceptedAt: ACCEPTED_AT,
        },
        issueChanges: businessPartnerPortalReprocessChanges().issueChanges,
      }),
    );
  });

  it('stamps doubtAcceptedAt with the time of the move, in the same move, so the doubt closes with the acceptance', async () => {
    await accept();

    expect(stateMover.main.mock.calls[0]![0].invoiceChanges.doubtAcceptedAt).toBe(ACCEPTED_AT);
    expect(stateMover.main).toHaveBeenCalledTimes(1);
  });

  it('stamps it again on a second acceptance of another doubt: the time is read per call', async () => {
    await accept();
    vi.setSystemTime(new Date('2026-11-13T08:00:00.000Z'));
    await accept();

    expect(stateMover.main.mock.calls[1]![0].invoiceChanges.doubtAcceptedAt).toBe(
      '2026-11-13T08:00:00.000Z',
    );
  });

  it.each([
    ['holds no DOUBTFUL_DOCUMENT', { issues: ['TAX_ERROR', 'DUPLICATED'] }],
    ['holds EXTRACTION_FAILED', { issues: ['DOUBTFUL_DOCUMENT', 'EXTRACTION_FAILED'] }],
    ['has no supplier assigned', { businessPartnerId: null }],
    ['is not IN_REVIEW', { stateId: ERROR_STATE_ID }],
  ])('rejects with a 409 an invoice that %s: nothing is moved', async (_label, override) => {
    findByIdService.main.mockResolvedValue({ ...acceptableInvoice, ...override });

    const rejection = await accept().catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(ConflictException);
    expect((rejection as ConflictException).getResponse()).toMatchObject({
      statusCode: 409,
      translation: 'business-partner-portal.error.purchaseInvoiceReviewNotAcceptable',
    });
    expect(stateMover.main).not.toHaveBeenCalled();
  });

  it('refuses outside the doubt without touching doubtAcceptedAt: no move, so nothing is written', async () => {
    findByIdService.main.mockResolvedValue({ ...acceptableInvoice, issues: ['TAX_ERROR'] });

    await expect(accept()).rejects.toBeInstanceOf(ConflictException);

    expect(stateMover.main).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when the invoice does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(accept()).rejects.toBeInstanceOf(NotFoundException);

    expect(stateMover.main).not.toHaveBeenCalled();
  });

  it('lets the refusal of the move reach the caller (the manual transition checks the roles)', async () => {
    stateMover.main.mockRejectedValue(new Error('role not allowed'));

    await expect(accept()).rejects.toThrow('role not allowed');
  });
});
