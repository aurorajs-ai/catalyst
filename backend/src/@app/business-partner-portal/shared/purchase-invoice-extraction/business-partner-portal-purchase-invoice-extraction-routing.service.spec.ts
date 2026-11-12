import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionStepTwoDecisionService } from '../extraction-step-two/business-partner-portal-extraction-step-two-decision.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService } from './business-partner-portal-purchase-invoice-extraction-routing.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService', () => {
  const INVOICE_ID = 'inv-1';
  const account = { id: 'account-1', roles: [] };
  const moved = { invoice: { id: INVOICE_ID }, state: { code: 'EXTRACTED' } };

  const identificationService = { main: vi.fn() };
  const stepTwoDecisionService = { main: vi.fn() };
  const stateMover = { moveToIfIn: vi.fn() };
  let sequence: string[];
  let service: BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService;

  const decide = (isNeeded: boolean) =>
    stepTwoDecisionService.main.mockImplementation(async () => {
      sequence.push('decide');
      return { decision: { isNeeded, reasons: [] }, snapshot: null };
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    identificationService.main.mockImplementation(async () => {
      sequence.push('identify');
    });
    stateMover.moveToIfIn.mockImplementation(async () => {
      sequence.push('move');
      return moved;
    });
    decide(false);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService,
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
          useValue: identificationService,
        },
        {
          provide: BusinessPartnerPortalExtractionStepTwoDecisionService,
          useValue: stepTwoDecisionService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService);
  });

  it('identifies first, then decides step 2 on what the identification stored, then moves', async () => {
    await service.main({
      invoiceId: INVOICE_ID,
      fromStateCode: 'RECEIVED',
      origin: 'IDENTIFICATION',
    });

    expect(sequence).toEqual(['identify', 'decide', 'move']);
    expect(identificationService.main).toHaveBeenCalledWith(
      INVOICE_ID,
      'IDENTIFICATION',
      undefined,
    );
  });

  it('moves to EXTENDING when step 2 is needed', async () => {
    decide(true);

    await service.main({
      invoiceId: INVOICE_ID,
      fromStateCode: 'RECEIVED',
      origin: 'IDENTIFICATION',
    });

    expect(stateMover.moveToIfIn).toHaveBeenCalledWith(INVOICE_ID, 'RECEIVED', 'EXTENDING', {
      account: undefined,
    });
  });

  it('moves to EXTRACTED when step 2 is not needed', async () => {
    await service.main({
      invoiceId: INVOICE_ID,
      fromStateCode: 'RECEIVED',
      origin: 'IDENTIFICATION',
    });

    expect(stateMover.moveToIfIn).toHaveBeenCalledWith(INVOICE_ID, 'RECEIVED', 'EXTRACTED', {
      account: undefined,
    });
  });

  it('moves only from the expected state: the guard of the mover is what protects a row that left it', async () => {
    stateMover.moveToIfIn.mockResolvedValue(null);

    const result = await service.main({
      invoiceId: INVOICE_ID,
      fromStateCode: 'IN_REVIEW',
      origin: 'RE_IDENTIFICATION',
    });

    expect(result).toBeNull();
    expect(stateMover.moveToIfIn.mock.calls[0].slice(0, 3)).toEqual([
      INVOICE_ID,
      'IN_REVIEW',
      expect.any(String),
    ]);
  });

  it('hands the changes of the caller to the move and the account to both the identification and the move', async () => {
    const changes = {
      invoiceChanges: { stepTwoDiscrepancies: [] },
      issueChanges: { remove: ['WITHOUT_SUPPLIER' as const] },
    };

    const result = await service.main({
      invoiceId: INVOICE_ID,
      fromStateCode: 'IN_REVIEW',
      origin: 'RE_IDENTIFICATION',
      account: account as never,
      changes: changes as never,
    });

    expect(result).toBe(moved);
    expect(identificationService.main).toHaveBeenCalledWith(
      INVOICE_ID,
      'RE_IDENTIFICATION',
      account,
    );
    expect(stateMover.moveToIfIn).toHaveBeenCalledWith(
      INVOICE_ID,
      'IN_REVIEW',
      'EXTRACTED',
      expect.objectContaining({ ...changes, account }),
    );
  });

  it('moves nothing when the identification fails: the error reaches the caller', async () => {
    identificationService.main.mockRejectedValue(new Error('rules engine down'));

    await expect(
      service.main({ invoiceId: INVOICE_ID, fromStateCode: 'RECEIVED', origin: 'IDENTIFICATION' }),
    ).rejects.toThrow('rules engine down');

    expect(stepTwoDecisionService.main).not.toHaveBeenCalled();
    expect(stateMover.moveToIfIn).not.toHaveBeenCalled();
  });

  describe('a doubtful invoice', () => {
    const MISMATCH = { readTin: 'A78914223', supplierTin: 'B83910570' };
    const identifiedAs = (status: string, tinMismatch: typeof MISMATCH | null = null) =>
      identificationService.main.mockImplementation(async () => {
        sequence.push('identify');
        return { supplier: { status, tinMismatch } };
      });
    // The decision of an invoice whose doubt is open: step 2 is needed even with nothing to read.
    const doubtOpen = () =>
      stepTwoDecisionService.main.mockImplementation(async () => {
        sequence.push('decide');
        return {
          decision: { isNeeded: true, isDoubtOpen: true, requestedFields: [] },
          snapshot: null,
        };
      });
    const route = () =>
      service.main({ invoiceId: INVOICE_ID, fromStateCode: 'RECEIVED', origin: 'IDENTIFICATION' });

    it.each([
      ['SEVERAL', null],
      ['NOT_FOUND', null],
      ['TIN_MISMATCH', MISMATCH],
    ])(
      'goes to EXTENDING, deciding step 2 and setting no supplier issue, when its supplier is %s: the reconciliation does not depend on the supplier',
      async (status, tinMismatch) => {
        identifiedAs(status, tinMismatch);
        doubtOpen();

        await route();

        expect(sequence).toEqual(['identify', 'decide', 'move']);
        expect(stateMover.moveToIfIn).toHaveBeenCalledTimes(1);
        expect(stateMover.moveToIfIn).toHaveBeenCalledWith(INVOICE_ID, 'RECEIVED', 'EXTENDING', {
          account: undefined,
        });
      },
    );

    it('never moves straight to IN_REVIEW: the review comes from step 2, which ends there', async () => {
      identifiedAs('NOT_FOUND');
      doubtOpen();

      await route();

      const targets = stateMover.moveToIfIn.mock.calls.map((call) => call[2]);
      expect(targets).not.toContain('IN_REVIEW');
    });

    it('goes to EXTENDING with nothing new to read on an open doubt (a reprocess of a reconciled invoice)', async () => {
      identifiedAs('ASSIGNED_BY_TIN');
      doubtOpen();

      await service.main({
        invoiceId: INVOICE_ID,
        fromStateCode: 'IN_REVIEW',
        origin: 'RE_IDENTIFICATION',
      });

      expect(stateMover.moveToIfIn).toHaveBeenCalledWith(INVOICE_ID, 'IN_REVIEW', 'EXTENDING', {
        account: undefined,
      });
    });

    it('goes to EXTRACTED with nothing to read and no open doubt, whatever the supplier', async () => {
      identifiedAs('NOT_FOUND');
      decide(false);

      await route();

      expect(stateMover.moveToIfIn).toHaveBeenCalledWith(INVOICE_ID, 'RECEIVED', 'EXTRACTED', {
        account: undefined,
      });
    });
  });
});
