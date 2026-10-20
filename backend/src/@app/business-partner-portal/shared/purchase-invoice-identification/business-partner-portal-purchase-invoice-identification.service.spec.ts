import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTracesService } from '@app/business-partner-portal/purchase-invoice-trace/application/get/business-partner-portal-get-purchase-invoice-traces.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionStepTwoDecisionService } from '../extraction-step-two/business-partner-portal-extraction-step-two-decision.service.js';
import { BusinessPartnerPortalRequiredExtractionFieldsService } from '../extraction-step-two/business-partner-portal-required-extraction-fields.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxValidationService } from '../purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceDuplicateService } from './business-partner-portal-purchase-invoice-duplicate.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from './business-partner-portal-purchase-invoice-identification-verdict.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from './business-partner-portal-purchase-invoice-identification.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceIdentificationService', () => {
  const resolveService = { main: vi.fn() };
  // The two rules tables, one entry method each: identification first, business second.
  const rulesEvaluationService = { identifySupplier: vi.fn(), main: vi.fn() };
  const verdictService = { main: vi.fn() };
  const duplicateService = { main: vi.fn() };
  const taxValidationService = { main: vi.fn() };
  const decisionService = { main: vi.fn() };
  const requiredFieldsService = { main: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const getTracesService = { main: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceIdentificationService;

  const identified = (isSupplierAssociated: boolean) => ({
    result: { rules: [] },
    isSupplierAssociated,
  });
  const business = (isDeleted: boolean) => ({ result: { rules: [] }, isDeleted });
  const outcomeOf = (supplier: Record<string, unknown>) => ({
    invoiceId: 'invoice-1',
    legalEntityId: 'legal-entity-1',
    supplier,
    legalEntity: { status: 'KEPT', readTin: null },
  });
  // What the step 2 job reconciled: `resume` is the only way it reaches the business evaluation.
  const stepTwoFieldReads = [
    { scope: 'HEADER', origin: 'FIXED', code: 'supplierInvoiceNumber', isDiscrepant: true },
  ] as never;
  const stepTwoNeeded = {
    decision: {
      isNeeded: true,
      requestedFields: [],
      reasons: [{ kind: 'PROFILE_FIELD', scope: 'HEADER', origin: 'CUSTOM', code: 'agencyCode' }],
    },
    snapshot: null,
  };
  const stepTwoNotNeeded = {
    decision: { isNeeded: false, requestedFields: [], reasons: [] },
    snapshot: null,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    resolveService.main.mockResolvedValue({ invoiceId: 'invoice-1' });
    rulesEvaluationService.identifySupplier.mockResolvedValue(identified(false));
    rulesEvaluationService.main.mockResolvedValue(business(false));
    decisionService.main.mockResolvedValue(stepTwoNotNeeded);
    requiredFieldsService.main.mockResolvedValue({ isMissing: false });
    verdictService.main.mockResolvedValue(undefined);
    duplicateService.main.mockResolvedValue(undefined);
    taxValidationService.main.mockResolvedValue(undefined);
    stateMover.moveTo.mockResolvedValue(undefined);
    createTraceService.main.mockResolvedValue(undefined);
    getTracesService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceIdentificationService,
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
          useValue: resolveService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
          useValue: rulesEvaluationService,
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
        {
          provide: BusinessPartnerPortalExtractionStepTwoDecisionService,
          useValue: decisionService,
        },
        {
          provide: BusinessPartnerPortalRequiredExtractionFieldsService,
          useValue: requiredFieldsService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoiceTracesService,
          useValue: getTracesService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceIdentificationService);
  });

  describe('a pass that does not pause', () => {
    it('runs resolve, the identification rules, the required check, the business rules, the verdict with the outcome unchanged, the duplicate check and the tax validation, in that order', async () => {
      const sequence: string[] = [];
      const outcome = { invoiceId: 'invoice-1', marker: 'the object resolve returned' };
      resolveService.main.mockImplementation(async () => {
        sequence.push('resolve');
        return outcome;
      });
      rulesEvaluationService.identifySupplier.mockImplementation(async () => {
        sequence.push('identification rules');
        return identified(false);
      });
      requiredFieldsService.main.mockImplementation(async () => {
        sequence.push('required check');
        return { isMissing: false };
      });
      rulesEvaluationService.main.mockImplementation(async () => {
        sequence.push('business rules');
        return business(false);
      });
      verdictService.main.mockImplementation(async () => {
        sequence.push('verdict');
      });
      duplicateService.main.mockImplementation(async () => {
        sequence.push('duplicate');
      });
      taxValidationService.main.mockImplementation(async () => {
        sequence.push('taxes');
      });

      await service.main('invoice-1', 'RE_IDENTIFICATION');

      expect(resolveService.main).toHaveBeenCalledWith({
        invoiceId: 'invoice-1',
        origin: 'RE_IDENTIFICATION',
      });
      expect(verdictService.main.mock.calls[0][0]).toBe(outcome);
      expect(sequence).toEqual([
        'resolve',
        'identification rules',
        'required check',
        'business rules',
        'verdict',
        'duplicate',
        'taxes',
      ]);
    });

    it('on the first pass with step 2 not needed decides, then runs the same steps', async () => {
      decisionService.main.mockResolvedValue(stepTwoNotNeeded);

      await service.main('invoice-1', 'IDENTIFICATION');

      expect(decisionService.main).toHaveBeenCalledWith('invoice-1');
      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(requiredFieldsService.main).toHaveBeenCalledTimes(1);
      expect(rulesEvaluationService.main).toHaveBeenCalledTimes(1);
      expect(verdictService.main).toHaveBeenCalledTimes(1);
      expect(duplicateService.main).toHaveBeenCalledTimes(1);
      expect(taxValidationService.main).toHaveBeenCalledTimes(1);
    });

    it('decides after the identification rules, so the model knows the supplier a rule assigned', async () => {
      const sequence: string[] = [];
      rulesEvaluationService.identifySupplier.mockImplementation(async () => {
        sequence.push('identification rules');
        return identified(false);
      });
      decisionService.main.mockImplementation(async () => {
        sequence.push('decision');
        return stepTwoNotNeeded;
      });

      await service.main('invoice-1', 'IDENTIFICATION');

      expect(sequence).toEqual(['identification rules', 'decision']);
    });

    it.each(['RE_IDENTIFICATION', 'MANUAL_ASSIGNMENT', 'RULES_ENGINE'] as const)(
      'never decides step 2 for the origin %s, and always runs the required check',
      async (origin) => {
        await service.main('invoice-1', origin);

        expect(decisionService.main).not.toHaveBeenCalled();
        expect(stateMover.moveTo).not.toHaveBeenCalled();
        expect(requiredFieldsService.main).toHaveBeenCalledTimes(1);
      },
    );
  });

  describe('the first pass pauses when step 2 is needed', () => {
    beforeEach(() => {
      decisionService.main.mockResolvedValue(stepTwoNeeded);
    });

    it('moves the invoice to EXTENSION_IN_PROGRESS and runs nothing after the decision', async () => {
      const result = await service.main('invoice-1', 'IDENTIFICATION');

      expect(result).toEqual({ isDeleted: false });
      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'invoice-1',
        'EXTENSION_IN_PROGRESS',
        undefined,
        expect.any(Function),
      );
      expect(requiredFieldsService.main).not.toHaveBeenCalled();
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
      expect(verdictService.main).not.toHaveBeenCalled();
      expect(duplicateService.main).not.toHaveBeenCalled();
      expect(taxValidationService.main).not.toHaveBeenCalled();
    });

    it('records the resolve outcome, the association and the reasons in the transaction of the move', async () => {
      const outcome = outcomeOf({ status: 'NOT_FOUND', tinMismatch: null });
      resolveService.main.mockResolvedValue(outcome);
      rulesEvaluationService.identifySupplier.mockResolvedValue(identified(true));

      await service.main('invoice-1', 'IDENTIFICATION');

      const callback = stateMover.moveTo.mock.calls[0]![3] as (meta: unknown) => Promise<void>;
      expect(createTraceService.main).not.toHaveBeenCalled();
      const transactionMeta = { repositoryOptions: { transaction: 'MOVE_TX' } };
      await callback(transactionMeta);

      const [payload, meta] = createTraceService.main.mock.calls[0]!;
      expect(payload).toMatchObject({
        purchaseInvoiceHeaderId: 'invoice-1',
        eventType:
          BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_REQUESTED,
        accountId: null,
        detail: {
          outcome,
          isSupplierAssociated: true,
          reasons: stepTwoNeeded.decision.reasons,
        },
      });
      expect(meta).toBe(transactionMeta);
    });
  });

  describe('a required field is missing', () => {
    it('stops the pipeline before the business rules', async () => {
      requiredFieldsService.main.mockResolvedValue({ isMissing: true });

      const result = await service.main('invoice-1', 'RE_IDENTIFICATION');

      expect(result).toEqual({ isDeleted: false });
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
      expect(verdictService.main).not.toHaveBeenCalled();
      expect(duplicateService.main).not.toHaveBeenCalled();
      expect(taxValidationService.main).not.toHaveBeenCalled();
    });
  });

  describe('resume', () => {
    const recorded = (isSupplierAssociated: boolean, outcome: Record<string, unknown>) => [
      {
        eventType:
          BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_REQUESTED,
        detail: { outcome, isSupplierAssociated, reasons: [] },
      },
    ];

    it('reads the latest REQUESTED trace of the invoice', async () => {
      getTracesService.main.mockResolvedValue(
        recorded(false, outcomeOf({ status: 'KEPT', tinMismatch: null })),
      );

      await service.resume('invoice-1', stepTwoFieldReads);

      expect(getTracesService.main).toHaveBeenCalledWith(
        {
          where: {
            purchaseInvoiceHeaderId: { eq: 'invoice-1' },
            eventType: {
              eq: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_REQUESTED,
            },
          },
          order: [{ field: 'rowId', dir: 'desc' }],
          limit: 1,
        },
        undefined,
        undefined,
      );
    });

    it('calls neither resolve nor the identification rules, and does not decide again', async () => {
      getTracesService.main.mockResolvedValue(
        recorded(false, outcomeOf({ status: 'KEPT', tinMismatch: null })),
      );

      await service.resume('invoice-1', stepTwoFieldReads);

      expect(resolveService.main).not.toHaveBeenCalled();
      expect(rulesEvaluationService.identifySupplier).not.toHaveBeenCalled();
      expect(decisionService.main).not.toHaveBeenCalled();
    });

    it('runs the required check, the business rules, the verdict, the duplicate check and the tax validation, in that order', async () => {
      const sequence: string[] = [];
      getTracesService.main.mockResolvedValue(
        recorded(false, outcomeOf({ status: 'KEPT', tinMismatch: null })),
      );
      requiredFieldsService.main.mockImplementation(async () => {
        sequence.push('required check');
        return { isMissing: false };
      });
      rulesEvaluationService.main.mockImplementation(async () => {
        sequence.push('business rules');
        return business(false);
      });
      verdictService.main.mockImplementation(async () => {
        sequence.push('verdict');
      });
      duplicateService.main.mockImplementation(async () => {
        sequence.push('duplicate');
      });
      taxValidationService.main.mockImplementation(async () => {
        sequence.push('taxes');
      });

      await service.resume('invoice-1', stepTwoFieldReads);

      expect(sequence).toEqual([
        'required check',
        'business rules',
        'verdict',
        'duplicate',
        'taxes',
      ]);
    });

    it('hands the verdict the recorded mismatch, which a second resolve would have lost', async () => {
      const mismatch = { readTin: 'FR123', supplierTin: 'ES123' };
      getTracesService.main.mockResolvedValue(
        recorded(false, outcomeOf({ status: 'ASSIGNED_BY_TIN', tinMismatch: mismatch })),
      );

      await service.resume('invoice-1', stepTwoFieldReads);

      expect(verdictService.main).toHaveBeenCalledWith(
        outcomeOf({ status: 'ASSIGNED_BY_TIN', tinMismatch: mismatch }),
      );
    });

    it('hands the verdict the supplier as assigned by a rule when the recorded run associated one', async () => {
      getTracesService.main.mockResolvedValue(
        recorded(
          true,
          outcomeOf({ status: 'NOT_FOUND', tinMismatch: { readTin: 'FR1', supplierTin: null } }),
        ),
      );

      await service.resume('invoice-1', stepTwoFieldReads);

      expect(verdictService.main).toHaveBeenCalledWith(
        outcomeOf({ status: 'ASSIGNED_BY_RULE', tinMismatch: null }),
      );
    });

    it('fails visibly when the invoice has no REQUESTED trace, instead of resolving again', async () => {
      getTracesService.main.mockResolvedValue([]);

      await expect(service.resume('invoice-1', stepTwoFieldReads)).rejects.toThrow(
        'EXTRACTION_STEP_TWO_REQUESTED',
      );

      expect(resolveService.main).not.toHaveBeenCalled();
      expect(verdictService.main).not.toHaveBeenCalled();
    });

    it('fails visibly when the recorded detail does not have the expected shape', async () => {
      getTracesService.main.mockResolvedValue([
        {
          eventType:
            BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_REQUESTED,
          detail: { outcome: 'garbage' },
        },
      ]);

      await expect(service.resume('invoice-1', stepTwoFieldReads)).rejects.toThrow('recorded');
      expect(verdictService.main).not.toHaveBeenCalled();
    });

    it('stops at a missing required field, like every pass', async () => {
      getTracesService.main.mockResolvedValue(
        recorded(false, outcomeOf({ status: 'KEPT', tinMismatch: null })),
      );
      requiredFieldsService.main.mockResolvedValue({ isMissing: true });

      expect(await service.resume('invoice-1', stepTwoFieldReads)).toEqual({ isDeleted: false });
      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
      expect(rulesEvaluationService.identifySupplier).not.toHaveBeenCalled();
    });

    it('hands the business evaluation the step 2 reads of that run, and only them', async () => {
      getTracesService.main.mockResolvedValue(
        recorded(false, outcomeOf({ status: 'KEPT', tinMismatch: null })),
      );

      await service.resume('invoice-1', stepTwoFieldReads);

      expect(rulesEvaluationService.main).toHaveBeenCalledTimes(1);
      expect(rulesEvaluationService.main.mock.calls[0][0]).toStrictEqual({
        invoiceId: 'invoice-1',
        stepTwoFieldReads,
      });
    });

    it('forwards the account together with the reads', async () => {
      getTracesService.main.mockResolvedValue(
        recorded(false, outcomeOf({ status: 'KEPT', tinMismatch: null })),
      );
      const account = { id: 'account-1', roles: [] };

      await service.resume('invoice-1', stepTwoFieldReads, account as any);

      expect(rulesEvaluationService.main.mock.calls[0][0]).toStrictEqual({
        invoiceId: 'invoice-1',
        handlerMeta: { currentAccount: account },
        stepTwoFieldReads,
      });
    });

    it('stops at a business DELETE and says so', async () => {
      getTracesService.main.mockResolvedValue(
        recorded(false, outcomeOf({ status: 'KEPT', tinMismatch: null })),
      );
      rulesEvaluationService.main.mockResolvedValue(business(true));

      expect(await service.resume('invoice-1', stepTwoFieldReads)).toEqual({ isDeleted: true });
      expect(verdictService.main).not.toHaveBeenCalled();
    });
  });

  describe('rules-engine evaluation between resolve and verdict', () => {
    it('after a succeeded ASSOCIATE_TO_SUPPLIER the verdict gets the supplier as assigned by a rule and no TIN mismatch, the rest of the outcome untouched', async () => {
      resolveService.main.mockResolvedValue(
        outcomeOf({
          status: 'NOT_FOUND',
          tinMismatch: { readTin: 'FR123', supplierTin: 'ES123' },
        }),
      );
      rulesEvaluationService.identifySupplier.mockResolvedValue(identified(true));

      await service.main('invoice-1', 'IDENTIFICATION');

      expect(verdictService.main).toHaveBeenCalledWith(
        outcomeOf({ status: 'ASSIGNED_BY_RULE', tinMismatch: null }),
      );
    });

    it('hands the resolve outcome to the verdict unchanged when no identification rule associated a supplier', async () => {
      const outcome = outcomeOf({
        status: 'NOT_FOUND',
        tinMismatch: { readTin: 'FR123', supplierTin: 'ES123' },
      });
      resolveService.main.mockResolvedValue(outcome);

      await service.main('invoice-1', 'IDENTIFICATION');

      expect(verdictService.main.mock.calls[0][0]).toBe(outcome);
    });

    it('stops the pipeline when a business DELETE succeeded: no verdict, no duplicate check, no tax validation', async () => {
      rulesEvaluationService.main.mockResolvedValue(business(true));

      await service.main('invoice-1', 'IDENTIFICATION');

      expect(verdictService.main).not.toHaveBeenCalled();
      expect(duplicateService.main).not.toHaveBeenCalled();
      expect(taxValidationService.main).not.toHaveBeenCalled();
    });

    it('forwards the account of a user-triggered run to BOTH evaluations and nothing else of the caller context', async () => {
      const account = { id: 'account-1', roles: [] };

      await service.main('invoice-1', 'RE_IDENTIFICATION', account as any);

      // Only `currentAccount`: no repository options, so no transaction can leak into the pipeline.
      expect(rulesEvaluationService.identifySupplier.mock.calls[0][0]).toStrictEqual({
        invoiceId: 'invoice-1',
        handlerMeta: { currentAccount: account },
      });
      expect(rulesEvaluationService.main.mock.calls[0][0]).toStrictEqual({
        invoiceId: 'invoice-1',
        handlerMeta: { currentAccount: account },
      });
    });

    it('evaluates both tables without an account for a system run', async () => {
      await service.main('invoice-1', 'IDENTIFICATION');

      expect(rulesEvaluationService.identifySupplier.mock.calls[0][0]).toStrictEqual({
        invoiceId: 'invoice-1',
      });
      expect(rulesEvaluationService.main.mock.calls[0][0]).toStrictEqual({
        invoiceId: 'invoice-1',
      });
    });

    it.each(['IDENTIFICATION', 'RE_IDENTIFICATION'] as const)(
      'a %s pass hands the business evaluation no step 2 reads',
      async (origin) => {
        await service.main('invoice-1', origin);

        expect(rulesEvaluationService.main.mock.calls[0][0]).not.toHaveProperty(
          'stepTwoFieldReads',
        );
      },
    );

    it('a first pass that decides step 2 is not needed hands the business evaluation no reads', async () => {
      decisionService.main.mockResolvedValue(stepTwoNotNeeded);

      await service.main('invoice-1', 'IDENTIFICATION');

      expect(rulesEvaluationService.main.mock.calls[0][0]).not.toHaveProperty('stepTwoFieldReads');
    });

    it('tells its caller whether a rule deleted the invoice', async () => {
      expect(await service.main('invoice-1', 'IDENTIFICATION')).toEqual({ isDeleted: false });

      rulesEvaluationService.main.mockResolvedValue(business(true));
      expect(await service.main('invoice-1', 'IDENTIFICATION')).toEqual({ isDeleted: true });
    });

    it('does not run the business rules nor the verdict when the identification evaluation fails', async () => {
      rulesEvaluationService.identifySupplier.mockRejectedValue(new Error('identification failed'));

      await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow(
        'identification failed',
      );

      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
      expect(verdictService.main).not.toHaveBeenCalled();
    });

    it('does not run the verdict when the business evaluation fails', async () => {
      rulesEvaluationService.main.mockRejectedValue(new Error('rules failed'));

      await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow('rules failed');

      expect(verdictService.main).not.toHaveBeenCalled();
    });
  });

  it('does not run the verdict when resolve fails', async () => {
    resolveService.main.mockRejectedValue(new Error('resolve failed'));

    await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow('resolve failed');

    expect(rulesEvaluationService.identifySupplier).not.toHaveBeenCalled();
    expect(verdictService.main).not.toHaveBeenCalled();
    expect(duplicateService.main).not.toHaveBeenCalled();
    expect(taxValidationService.main).not.toHaveBeenCalled();
  });

  it('does not check duplicates when the verdict fails', async () => {
    verdictService.main.mockRejectedValue(new Error('verdict failed'));

    await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow('verdict failed');

    expect(duplicateService.main).not.toHaveBeenCalled();
    expect(taxValidationService.main).not.toHaveBeenCalled();
  });

  it('does not validate the taxes when the duplicate check fails', async () => {
    duplicateService.main.mockRejectedValue(new Error('duplicate failed'));

    await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow('duplicate failed');

    expect(taxValidationService.main).not.toHaveBeenCalled();
  });

  it('depends on no OCR provider and no model: re-running never repeats the OCR, and only the step 2 job calls the model', () => {
    const dependencies: unknown[] = Reflect.getMetadata(
      'design:paramtypes',
      BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    );

    expect(dependencies).toEqual([
      BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
      BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
      BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
      BusinessPartnerPortalPurchaseInvoiceDuplicateService,
      BusinessPartnerPortalPurchaseInvoiceTaxValidationService,
      BusinessPartnerPortalExtractionStepTwoDecisionService,
      BusinessPartnerPortalRequiredExtractionFieldsService,
      BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
      BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
      BusinessPartnerPortalGetPurchaseInvoiceTracesService,
    ]);
  });
});
