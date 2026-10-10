import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler } from './business-partner-portal-force-duplicate-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const DUPLICATE_STATE_ID = '22222222-2222-4222-8222-222222222222';
  const EXTRACTED_STATE_ID = '33333333-3333-4333-8333-333333333333';
  const account = { id: 'account-1', roles: [{ id: 'role-1' }] };

  const duplicateInvoice = { id: INVOICE_ID, stateId: DUPLICATE_STATE_ID };
  const reidentifiedInvoice = {
    id: INVOICE_ID,
    stateId: EXTRACTED_STATE_ID,
    isDuplicateForced: true,
  };

  const movedInvoice = { id: INVOICE_ID, stateId: EXTRACTED_STATE_ID, isDuplicateForced: true };

  const findByIdService = { main: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const stateMover = { main: vi.fn() };
  const identificationService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const sequence: string[] = [];

  let handler: BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler;

  const force = (meta: object = { currentAccount: account }) =>
    handler.main({ id: INVOICE_ID }, meta as never);

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence.length = 0;
    findByIdService.main
      .mockResolvedValueOnce(duplicateInvoice)
      .mockResolvedValue(reidentifiedInvoice);
    stateReader.findStateByCode.mockImplementation(async (_entityType: string, code: string) => ({
      id: code === 'DUPLICATE' ? DUPLICATE_STATE_ID : EXTRACTED_STATE_ID,
      code,
    }));
    stateMover.main.mockImplementation(async () => {
      sequence.push('move');
      return { invoice: movedInvoice };
    });
    identificationService.main.mockImplementation(async () => {
      sequence.push('identify');
      return { isDeleted: false };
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
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
          useValue: identificationService,
        },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler);
  });

  it('moves the invoice back to EXTRACTED in MANUAL mode with the current account and sets the flag in that same move', async () => {
    await force();

    expect(stateMover.main).toHaveBeenCalledTimes(1);
    expect(stateMover.main).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceId: INVOICE_ID,
        toStateId: EXTRACTED_STATE_ID,
        isAutomatic: false,
        account,
        invoiceChanges: { isDuplicateForced: true },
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

  it('runs the identification with the RE_IDENTIFICATION origin after the move, and returns the re-read invoice', async () => {
    const result = await force();

    // The account of the reviewer travels, so the rules trace names who triggered the evaluation.
    expect(identificationService.main).toHaveBeenCalledWith(
      INVOICE_ID,
      'RE_IDENTIFICATION',
      account,
    );
    expect(sequence).toEqual(['move', 'identify']);
    expect(result).toBe(reidentifiedInvoice);
  });

  it('returns the invoice as moved, without re-reading it, when a rule deleted it during the identification', async () => {
    identificationService.main.mockResolvedValue({ isDeleted: true });
    findByIdService.main.mockReset();
    findByIdService.main
      .mockResolvedValueOnce(duplicateInvoice)
      .mockRejectedValue(new NotFoundException('deleted by a rule'));

    await expect(force()).resolves.toBe(movedInvoice);
  });

  it.each(['IN_REVIEW', 'EXTRACTED', 'BLOCKED_WITHOUT_SUPPLIER'])(
    'rejects an invoice that is in %s, not DUPLICATE: nothing is moved, flagged nor identified',
    async (code) => {
      findByIdService.main.mockReset();
      findByIdService.main.mockResolvedValue({ id: INVOICE_ID, stateId: `STATE_OF_${code}` });

      await expect(force()).rejects.toBeInstanceOf(ConflictException);

      expect(stateMover.main).not.toHaveBeenCalled();
      expect(identificationService.main).not.toHaveBeenCalled();
    },
  );

  it('throws NotFoundException when the invoice does not exist', async () => {
    findByIdService.main.mockReset();
    findByIdService.main.mockResolvedValue(null);

    await expect(force()).rejects.toBeInstanceOf(NotFoundException);

    expect(stateMover.main).not.toHaveBeenCalled();
  });

  it('does not identify when the move is refused (the manual transition checks the roles)', async () => {
    stateMover.main.mockRejectedValue(new Error('role not allowed'));

    await expect(force()).rejects.toThrow('role not allowed');

    expect(identificationService.main).not.toHaveBeenCalled();
  });
});
