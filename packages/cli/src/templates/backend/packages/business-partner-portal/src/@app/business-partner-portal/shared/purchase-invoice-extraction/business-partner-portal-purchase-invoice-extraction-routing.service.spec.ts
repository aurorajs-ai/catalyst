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

  describe('doubtful document', () => {
    const route = () =>
      service.main({
        invoiceId: INVOICE_ID,
        fromStateCode: 'RECEIVED',
        origin: 'IDENTIFICATION',
        isDoubtful: true,
      });
    const MISMATCH = { readTin: 'A70000047', supplierTin: 'B70000013' };
    const identifiedAs = (status: string, tinMismatch: typeof MISMATCH | null = null) =>
      identificationService.main.mockImplementation(async () => {
        sequence.push('identify');
        return { supplier: { status, tinMismatch } };
      });

    it.each([
      ['SEVERAL', null, ['SEVERAL_SUPPLIERS']],
      ['NOT_FOUND', null, ['WITHOUT_SUPPLIER']],
      ['TIN_MISMATCH', MISMATCH, ['SUPPLIER_TIN_MISMATCH']],
      ['SEVERAL', MISMATCH, ['SEVERAL_SUPPLIERS', 'SUPPLIER_TIN_MISMATCH']],
    ])(
      'goes to IN_REVIEW holding DOUBTFUL_DOCUMENT and the supplier issue, without deciding step 2, when the supplier is %s',
      async (status, tinMismatch, supplierIssues) => {
        identifiedAs(status, tinMismatch);

        await route();

        expect(sequence).toEqual(['identify', 'move']);
        expect(stepTwoDecisionService.main).not.toHaveBeenCalled();
        expect(stateMover.moveToIfIn).toHaveBeenCalledWith(INVOICE_ID, 'RECEIVED', 'IN_REVIEW', {
          issueChanges: { add: ['DOUBTFUL_DOCUMENT', ...supplierIssues] },
          account: undefined,
        });
      },
    );

    it.each(['ASSIGNED_BY_CHANNEL', 'ASSIGNED_BY_TIN', 'ASSIGNED_BY_RULE', 'KEPT'])(
      'goes the usual way (EXTENDING when step 2 is needed) when the supplier is %s',
      async (status) => {
        identifiedAs(status);
        decide(true);

        await route();

        expect(stateMover.moveToIfIn).toHaveBeenCalledWith(INVOICE_ID, 'RECEIVED', 'EXTENDING', {
          account: undefined,
        });
      },
    );

    it('keeps the issue changes of the caller when it sends the invoice to review', async () => {
      identifiedAs('NOT_FOUND');

      await service.main({
        invoiceId: INVOICE_ID,
        fromStateCode: 'RECEIVED',
        origin: 'IDENTIFICATION',
        isDoubtful: true,
        changes: { issueChanges: { remove: ['WITHOUT_SUPPLIER' as const] } } as never,
      });

      expect(stateMover.moveToIfIn.mock.calls[0][3].issueChanges).toEqual({
        remove: ['WITHOUT_SUPPLIER'],
        add: ['DOUBTFUL_DOCUMENT', 'WITHOUT_SUPPLIER'],
      });
    });

    it('does not look at the supplier of a non-doubtful invoice', async () => {
      identifiedAs('NOT_FOUND');

      await service.main({
        invoiceId: INVOICE_ID,
        fromStateCode: 'RECEIVED',
        origin: 'IDENTIFICATION',
        isDoubtful: false,
      });

      expect(stateMover.moveToIfIn).toHaveBeenCalledWith(INVOICE_ID, 'RECEIVED', 'EXTRACTED', {
        account: undefined,
      });
    });
  });
});
