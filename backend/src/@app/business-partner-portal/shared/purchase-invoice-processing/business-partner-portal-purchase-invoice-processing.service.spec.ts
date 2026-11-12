import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionDoubtReaderService } from '../extraction-step-two/business-partner-portal-extraction-doubt-reader.service.js';
import { BusinessPartnerPortalRequiredExtractionFieldsService } from '../extraction-step-two/business-partner-portal-required-extraction-fields.service.js';
import { BusinessPartnerPortalPurchaseInvoiceDuplicateService } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxValidationService } from '../purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingService } from './business-partner-portal-purchase-invoice-processing.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceProcessingService', () => {
  const INVOICE_ID = 'inv-1';
  const outcome = { invoiceId: INVOICE_ID, marker: 'identification-outcome' };
  const none = { set: [], clear: [] as string[] };

  const stateMover = { moveToIfIn: vi.fn(), moveTo: vi.fn() };
  const findInvoiceService = { main: vi.fn() };
  const updateInvoiceService = { main: vi.fn() };
  const identificationService = { main: vi.fn() };
  const requiredFieldsService = { main: vi.fn() };
  const verdictService = { main: vi.fn() };
  const duplicateService = { main: vi.fn() };
  const taxValidationService = { main: vi.fn() };
  const rulesEvaluationService = { main: vi.fn() };
  const doubtReader = { main: vi.fn() };
  let sequence: string[];
  let service: BusinessPartnerPortalPurchaseInvoiceProcessingService;

  const check = (name: string, change: { set: string[]; clear: string[] }) => async () => {
    sequence.push(name);
    return change;
  };

  const checksFind = (
    found: Partial<Record<'required' | 'verdict' | 'duplicate' | 'tax', string[]>> = {},
  ) => {
    requiredFieldsService.main.mockImplementation(
      check('required', {
        set: found.required ?? [],
        clear: found.required ? [] : ['REQUIRED_FIELDS_MISSING'],
      }),
    );
    verdictService.main.mockImplementation(
      check('verdict', { set: found.verdict ?? [], clear: ['SEVERAL_SUPPLIERS'] }),
    );
    duplicateService.main.mockImplementation(
      check('duplicate', {
        set: found.duplicate ?? [],
        clear: found.duplicate ? [] : ['DUPLICATED'],
      }),
    );
    taxValidationService.main.mockImplementation(
      check('tax', { set: found.tax ?? [], clear: found.tax ? [] : ['TAX_ERROR'] }),
    );
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    stateMover.moveToIfIn.mockImplementation(async () => {
      sequence.push('claim');
      return { invoice: {}, state: {} };
    });
    stateMover.moveTo.mockImplementation(async (_id: string, code: string) => {
      sequence.push(`move:${code}`);
    });
    identificationService.main.mockImplementation(async () => {
      sequence.push('identification');
      return outcome;
    });
    findInvoiceService.main.mockResolvedValue({ id: INVOICE_ID, issues: [] });
    updateInvoiceService.main.mockImplementation(async () => {
      sequence.push('update-issues');
    });
    rulesEvaluationService.main.mockImplementation(async () => {
      sequence.push('business-table');
      return { result: {}, isDeleted: false };
    });
    doubtReader.main.mockResolvedValue({ isDoubtful: false });
    checksFind();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceProcessingService,
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateInvoiceService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
          useValue: identificationService,
        },
        {
          provide: BusinessPartnerPortalRequiredExtractionFieldsService,
          useValue: requiredFieldsService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
          useValue: verdictService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceDuplicateService,
          useValue: duplicateService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceTaxValidationService,
          useValue: taxValidationService,
        },
        { provide: BusinessPartnerPortalExtractionDoubtReaderService, useValue: doubtReader },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
          useValue: rulesEvaluationService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceProcessingService);
  });

  describe('a doubtful invoice nobody resolved (BR-BPP-PURCHASE-INVOICE-HEADER-070)', () => {
    it('never runs the business table: it moves to IN_REVIEW with DOUBTFUL_DOCUMENT, also after a manual entry to EXTRACTED', async () => {
      doubtReader.main.mockResolvedValue({ isDoubtful: true });
      findInvoiceService.main.mockResolvedValue({
        id: INVOICE_ID,
        issues: [],
        isDoubtResolved: false,
      });

      await service.main(INVOICE_ID);

      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).toHaveBeenCalledWith(
        INVOICE_ID,
        'IN_REVIEW',
        undefined,
        undefined,
        { issueChanges: { add: ['DOUBTFUL_DOCUMENT'] } },
      );
    });

    it('goes on to the checks and the business table once the doubt is resolved', async () => {
      doubtReader.main.mockResolvedValue({ isDoubtful: true });
      findInvoiceService.main.mockResolvedValue({
        id: INVOICE_ID,
        issues: [],
        isDoubtResolved: true,
      });

      await service.main(INVOICE_ID);

      expect(rulesEvaluationService.main).toHaveBeenCalled();
    });
  });

  describe('the claim', () => {
    it('moves EXTRACTED to PROCESSING only if the locked row is still in EXTRACTED', async () => {
      await service.main(INVOICE_ID);

      expect(stateMover.moveToIfIn).toHaveBeenCalledWith(INVOICE_ID, 'EXTRACTED', 'PROCESSING');
      expect(sequence[0]).toBe('claim');
    });

    it('ends without running any check or touching the invoice when the claim finds another state', async () => {
      stateMover.moveToIfIn.mockResolvedValue(null);

      await service.main(INVOICE_ID);

      expect(identificationService.main).not.toHaveBeenCalled();
      expect(requiredFieldsService.main).not.toHaveBeenCalled();
      expect(verdictService.main).not.toHaveBeenCalled();
      expect(duplicateService.main).not.toHaveBeenCalled();
      expect(taxValidationService.main).not.toHaveBeenCalled();
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(updateInvoiceService.main).not.toHaveBeenCalled();
    });
  });

  describe('the checks', () => {
    it('run in order: identification, required fields, verdict, duplicates, taxes', async () => {
      await service.main(INVOICE_ID);

      expect(sequence.slice(0, 6)).toEqual([
        'claim',
        'identification',
        'required',
        'verdict',
        'duplicate',
        'tax',
      ]);
    });

    it('identify again with the RE_IDENTIFICATION origin and hand the outcome, in memory, to the verdict', async () => {
      await service.main(INVOICE_ID);

      expect(identificationService.main).toHaveBeenCalledWith(INVOICE_ID, 'RE_IDENTIFICATION');
      expect(verdictService.main).toHaveBeenCalledWith(outcome);
    });

    it('all run even when an earlier one found its issue', async () => {
      checksFind({ required: ['REQUIRED_FIELDS_MISSING'], tax: ['TAX_ERROR'] });

      await service.main(INVOICE_ID);

      expect(sequence.slice(0, 6)).toEqual([
        'claim',
        'identification',
        'required',
        'verdict',
        'duplicate',
        'tax',
      ]);
    });
  });

  describe('an invoice with an issue', () => {
    it('moves to IN_REVIEW writing both issues in the move, without evaluating the business table', async () => {
      checksFind({ required: ['REQUIRED_FIELDS_MISSING'], tax: ['TAX_ERROR'] });

      await service.main(INVOICE_ID);

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        INVOICE_ID,
        'IN_REVIEW',
        undefined,
        undefined,
        {
          invoiceChanges: { issues: ['REQUIRED_FIELDS_MISSING', 'TAX_ERROR'] },
        },
      );
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
    });

    it('computes the issues as current minus the owned codes plus the found ones: a fixed issue goes, a person-owned one stays', async () => {
      findInvoiceService.main.mockResolvedValue({
        id: INVOICE_ID,
        issues: ['TAX_ERROR', 'SEVERAL_SUPPLIERS', 'DOUBTFUL_DOCUMENT'],
      });
      checksFind({ duplicate: ['DUPLICATED'] });

      await service.main(INVOICE_ID);

      expect(stateMover.moveTo.mock.calls[0][4]).toEqual({
        invoiceChanges: { issues: ['DOUBTFUL_DOCUMENT', 'DUPLICATED'] },
      });
    });

    it('still goes to review when the only issue left is one a person owns: it needs a person', async () => {
      findInvoiceService.main.mockResolvedValue({ id: INVOICE_ID, issues: ['EXTENDING_FAILED'] });

      await service.main(INVOICE_ID);

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        INVOICE_ID,
        'IN_REVIEW',
        undefined,
        undefined,
        {
          invoiceChanges: { issues: ['EXTENDING_FAILED'] },
        },
      );
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
    });

    it.each([
      ['a duplicate', { duplicate: ['DUPLICATED'] }, 'DUPLICATED'],
      ['a tax error', { tax: ['TAX_ERROR'] }, 'TAX_ERROR'],
      ['a missing supplier', { verdict: ['WITHOUT_SUPPLIER'] }, 'WITHOUT_SUPPLIER'],
    ])(
      '%s never reaches the business table, so no rule can approve or hold it',
      async (_label, found, issue) => {
        checksFind(found);

        await service.main(INVOICE_ID);

        expect(rulesEvaluationService.main).not.toHaveBeenCalled();
        expect(stateMover.moveTo.mock.calls[0][1]).toBe('IN_REVIEW');
        expect(stateMover.moveTo.mock.calls[0][4].invoiceChanges.issues).toContain(issue);
      },
    );
  });

  describe('an invoice with no issue', () => {
    it('evaluates the business table last and moves nothing itself', async () => {
      await service.main(INVOICE_ID);

      expect(sequence.at(-1)).toBe('business-table');
      expect(rulesEvaluationService.main).toHaveBeenCalledWith({ invoiceId: INVOICE_ID });
      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });

    it('writes nothing when the issues did not change', async () => {
      await service.main(INVOICE_ID);

      expect(updateInvoiceService.main).not.toHaveBeenCalled();
    });

    it('ignores RULE_REVIEW to decide, clears it before it evaluates, and leaves the others as they were', async () => {
      findInvoiceService.main.mockResolvedValue({ id: INVOICE_ID, issues: ['RULE_REVIEW'] });

      await service.main(INVOICE_ID);

      expect(updateInvoiceService.main).toHaveBeenCalledWith({ id: INVOICE_ID, issues: [] });
      expect(sequence.slice(-2)).toEqual(['update-issues', 'business-table']);
      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });

    it('leaves the invoice in PROCESSING when no rule moves it: nothing else moves it', async () => {
      await service.main(INVOICE_ID);

      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(stateMover.moveToIfIn).toHaveBeenCalledTimes(1);
    });
  });
});
