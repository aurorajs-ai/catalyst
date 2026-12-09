import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler } from './business-partner-portal-force-duplicate-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const IN_REVIEW_STATE_ID = '22222222-2222-4222-8222-222222222222';
  const EXTRACTED_STATE_ID = '33333333-3333-4333-8333-333333333333';
  const account = { id: 'account-1', roles: [{ id: 'role-1' }] };

  const duplicateInvoice = {
    id: INVOICE_ID,
    stateId: IN_REVIEW_STATE_ID,
    issues: ['DUPLICATED', 'TAX_ERROR'],
  };

  const movedInvoice = { id: INVOICE_ID, stateId: EXTRACTED_STATE_ID, isDuplicateForced: true };

  const findByIdService = { main: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const stateMover = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const sequence: string[] = [];

  let handler: BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler;

  const force = (meta: object = { currentAccount: account }) =>
    handler.main({ id: INVOICE_ID }, meta as never);

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence.length = 0;
    findByIdService.main.mockResolvedValue(duplicateInvoice);
    stateReader.findStateByCode.mockImplementation(
      async (_entityType: string, _field: string, code: string) => ({
        id: EXTRACTED_STATE_ID,
        code,
      }),
    );
    stateMover.main.mockImplementation(async () => {
      sequence.push('move');
      return { invoice: movedInvoice };
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler);
  });

  it('moves the invoice to EXTRACTED in MANUAL mode with the current account and sets the flag in that same move, as every manual move into EXTRACTED does', async () => {
    await force();

    expect(stateMover.main).toHaveBeenCalledTimes(1);
    expect(stateMover.main).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceId: INVOICE_ID,
        toStateId: EXTRACTED_STATE_ID,
        isAutomatic: false,
        account,
        invoiceChanges: { isDuplicateForced: true, stepTwoDiscrepancies: [] },
        issueChanges: {
          remove: expect.arrayContaining(['EXTENDING_FAILED', 'TIMEOUT']),
        },
      }),
    );
  });

  it('never takes the mode from the payload', async () => {
    await handler.main(
      { id: INVOICE_ID, isAutomatic: true } as never,
      { currentAccount: account } as never,
    );

    expect(stateMover.main.mock.calls[0][0].isAutomatic).toBe(false);
  });

  it('runs no check: it returns the invoice the move left, and PROCESSING clears DUPLICATED', async () => {
    const result = await force();

    expect(result).toBe(movedInvoice);
    expect(sequence).toEqual(['move']);
  });

  it.each([
    ['holds no DUPLICATED', []],
    ['holds other issues only', ['TAX_ERROR', 'WITHOUT_SUPPLIER']],
  ])(
    'rejects an invoice that %s with a 409: nothing is moved nor flagged',
    async (_label, issues) => {
      findByIdService.main.mockResolvedValue({ ...duplicateInvoice, issues });

      const rejection = await force().catch((error: unknown) => error);

      expect(rejection).toBeInstanceOf(ConflictException);
      expect((rejection as ConflictException).getResponse()).toMatchObject({
        statusCode: 409,
        translation: 'business-partner-portal.error.purchaseInvoiceNotDuplicate',
      });
      expect(stateMover.main).not.toHaveBeenCalled();
    },
  );

  it('throws NotFoundException when the invoice does not exist', async () => {
    findByIdService.main.mockReset();
    findByIdService.main.mockResolvedValue(null);

    await expect(force()).rejects.toBeInstanceOf(NotFoundException);

    expect(stateMover.main).not.toHaveBeenCalled();
  });

  it('lets the refusal of the move reach the caller (the manual transition checks the roles)', async () => {
    stateMover.main.mockRejectedValue(new Error('role not allowed'));

    await expect(force()).rejects.toThrow('role not allowed');
  });
});
