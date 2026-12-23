import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { RequestContext, RequestContextEnvelopeMissingError } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DelayedError, UnrecoverableError } from 'bullmq';
import { BusinessPartnerPortalExtractionDoubtReaderService } from './business-partner-portal-extraction-doubt-reader.service.js';
import { BusinessPartnerPortalExtractionStepTwoContextService } from './business-partner-portal-extraction-step-two-context.service.js';
import { BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError } from './business-partner-portal-extraction-step-two-custom-values-rejected.error.js';
import { BusinessPartnerPortalExtractionStepTwoEmptyService } from './business-partner-portal-extraction-step-two-empty.service.js';
import { BusinessPartnerPortalExtractionStepTwoFailureIssuesService } from './business-partner-portal-extraction-step-two-failure-issues.service.js';
import { BusinessPartnerPortalExtractionStepTwoUnrecoverableError } from './business-partner-portal-extraction-step-two-unrecoverable.error.js';
import { BusinessPartnerPortalExtractionStepTwoWriterService } from './business-partner-portal-extraction-step-two-writer.service.js';
import { BusinessPartnerPortalExtractionStepTwoService } from './business-partner-portal-extraction-step-two.service.js';
import { BusinessPartnerPortalExtractionStepTwoWorker } from './business-partner-portal-extraction-step-two.worker.js';

const JOB_ENVELOPE = {
  correlationId: 'corr-job',
  actor: { kind: 'account', id: 'account-job' },
  impersonatedBy: null,
  tenants: ['tenant-job'],
} as const;

describe('BusinessPartnerPortalExtractionStepTwoWorker', () => {
  const findInvoiceService = { main: vi.fn() };
  const contextService = { main: vi.fn() };
  const stepTwo = { submit: vi.fn(), collect: vi.fn() };
  const writer = { main: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const txMeta = { repositoryOptions: { transaction: { marker: 'MOVE_TX' } } };
  const createTraceService = { main: vi.fn() };
  const doubtReader = { main: vi.fn() };
  let sequence: string[];
  let worker: BusinessPartnerPortalExtractionStepTwoWorker;

  const headerField = (code: string, origin = Origin.FIXED) => ({
    scope: Scope.HEADER,
    origin,
    code,
    dictionaryContext: null,
    profileContext: null,
    admittedValues: [],
    choices: null,
    isRequired: false,
  });

  const context = (overrides: Record<string, unknown> = {}) => ({
    request: {
      document: {
        content: Buffer.from('%PDF'),
        mediaType: 'application/pdf',
        reference: 'document-1',
      },
      requestedFields: [],
      positions: [],
      doubtReview: null,
    },
    requestedFields: [headerField('invoiceDate')],
    current: { header: { fixed: { invoiceDate: '2026-10-01' }, custom: {} }, positions: [] },
    snapshot: {
      header: { invoiceDate: '2026-10-01', subtotal: 300 },
      positions: [],
      extraFields: [],
      doubt: { reasons: [{ code: 'MODEL_NEEDS_REVIEW', reviewReason: 'x' }], review: null },
      readings: [
        { step: 'STEP_ONE', model: 'haiku', promptVersion: 'step-one-v4', replacedFields: [] },
      ],
    },
    customFields: {},
    isDoubtUnresolved: false,
    stepTwoDiscrepancies: [],
    positionTaxes: [],
    ...overrides,
  });

  // What `headerField('invoiceDate')` records: the request only, never `choices` or `isRequired`.
  const ASKED_INVOICE_DATE = {
    scope: Scope.HEADER,
    origin: Origin.FIXED,
    code: 'invoiceDate',
    dictionaryContext: null,
    profileContext: null,
    admittedValues: [],
  };

  const READ_BY = {
    agent: 'invoice-fields',
    version: '1.0',
    runId: 'run-2',
    model: 'sonnet-dated',
  };

  const job = (data: Record<string, unknown> = { invoiceId: 'inv-1' }, opts: object = {}) => ({
    data: { ...data, __requestContext: JOB_ENVELOPE },
    attemptsMade: 1,
    opts: { attempts: 5, ...opts },
    updateData: vi.fn(async (_data?: Record<string, unknown>) => {
      sequence.push('updateData');
    }),
    moveToDelayed: vi.fn(async () => {
      sequence.push('moveToDelayed');
    }),
  });

  // A job BullMQ rebuilds from what `updateData` persisted: exactly that data, nothing re-added.
  const persistedJob = (data: Record<string, unknown>) => ({ ...job(), data });

  /** The `extra` argument (5th) of the move to EXTRACTED / IN_REVIEW. */
  const movedWith = () => stateMover.moveTo.mock.calls.at(-1)![4];

  const inState = (code: string) =>
    findInvoiceService.main.mockResolvedValue({ id: 'inv-1', state: { code } });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    inState('EXTENDING');
    contextService.main.mockResolvedValue(context());
    doubtReader.main.mockResolvedValue({ isDoubtful: false });
    stepTwo.submit.mockResolvedValue({
      status: 'completed',
      answer: { header: [{ code: 'invoiceDate', value: '2026-10-02' }], lines: [] },
    });
    stepTwo.collect.mockResolvedValue({
      status: 'completed',
      answer: { header: [{ code: 'invoiceDate', value: '2026-10-02' }], lines: [] },
    });
    writer.main.mockImplementation(async () => {
      sequence.push('write');
    });
    stateMover.moveTo.mockImplementation(
      async (
        _id: string,
        code: string,
        _meta?: unknown,
        inTransaction?: (meta: unknown) => Promise<void>,
      ) => {
        await inTransaction?.(txMeta);
        sequence.push(`move:${code}`);
      },
    );
    createTraceService.main.mockImplementation(async () => {
      sequence.push('trace');
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoWorker,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        { provide: BusinessPartnerPortalExtractionStepTwoContextService, useValue: contextService },
        { provide: BusinessPartnerPortalExtractionDoubtReaderService, useValue: doubtReader },
        BusinessPartnerPortalExtractionStepTwoFailureIssuesService,
        { provide: BusinessPartnerPortalExtractionStepTwoService, useValue: stepTwo },
        { provide: BusinessPartnerPortalExtractionStepTwoWriterService, useValue: writer },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
      ],
    }).compile();

    worker = moduleRef.get(BusinessPartnerPortalExtractionStepTwoWorker);
  });

  describe('while the invoice is not waiting for step 2', () => {
    it.each(['EXTRACTED', 'IN_REVIEW', 'ERROR', 'PROCESSING'])(
      'does nothing when the invoice is in %s: a person may have moved it meanwhile',
      async (code) => {
        inState(code);

        await worker.process(job() as never, 'token');

        expect(contextService.main).not.toHaveBeenCalled();
        expect(stepTwo.submit).not.toHaveBeenCalled();
        expect(writer.main).not.toHaveBeenCalled();
      },
    );

    it('does nothing when the invoice no longer exists', async () => {
      findInvoiceService.main.mockResolvedValue(null);

      await worker.process(job() as never, 'token');

      expect(stepTwo.submit).not.toHaveBeenCalled();
    });
  });

  describe('a doubtful invoice (the document was classified DOUBTFUL)', () => {
    const REVIEW = {
      fields: { header: [{ code: 'subtotal', value: '261' }], lines: [], taxBreakdowns: [] },
      actions: [
        {
          field: 'subtotal',
          kind: 'correct',
          from: '300',
          to: '261',
          evidence: ['Total 290.00'],
          explanation: 'Commission deducted',
          operation: { operands: [290, 29], operator: 'subtract', result: 261 },
        },
      ],
      reconciled: true,
      humanReviewReason: null,
      reasonAnswers: [],
      lineTaxCorrections: [],
      removedTaxBreakdowns: [],
    };
    const READING = {
      agent: 'invoice-fields',
      version: '1.0',
      runId: 'run-2',
      model: 'sonnet-dated',
    };
    const doubtful = (overrides: Record<string, unknown> = {}, requestedFields = []) =>
      contextService.main.mockResolvedValue(
        context({
          isDoubtUnresolved: true,
          requestedFields,
          current: {
            header: { fixed: { invoiceDate: '2026-10-01', subtotal: 300 }, custom: {} },
            positions: [],
          },
          request: {
            document: {
              content: Buffer.from('%PDF'),
              mediaType: 'application/pdf',
              reference: 'document-1',
            },
            requestedFields: [],
            positions: [],
            doubtReview: { reasons: [], stepOneReading: {} },
          },
          ...overrides,
        }),
      );
    const reviewed = (review: unknown = REVIEW) =>
      stepTwo.submit.mockResolvedValue({
        status: 'completed',
        answer: { header: [], lines: [], review },
        reading: READING,
      });

    it('ends in IN_REVIEW with DOUBTFUL_DOCUMENT, in the same move as the writes, when nothing resolves the doubt (no supplier located)', async () => {
      doubtful();
      reviewed();

      await worker.process(job() as never, 'token');

      expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'IN_REVIEW',
        undefined,
        expect.any(Function),
        expect.objectContaining({ issueChanges: { add: ['DOUBTFUL_DOCUMENT'] } }),
      );
      expect(writer.main.mock.calls[0]![2]).toBe(txMeta);
    });

    it('applies the values of the review through the reconciliation', async () => {
      doubtful();
      reviewed();

      await worker.process(job() as never, 'token');

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.writes.header.fixed).toEqual({ subtotal: 261 });
      expect(reconciliation.snapshot.header.subtotal).toBe(261);
    });

    it('does not apply a value whose operation is false, and records OPERATION_INVALID', async () => {
      doubtful();
      reviewed({
        ...REVIEW,
        actions: [
          {
            ...REVIEW.actions[0],
            operation: { operands: [290, 29], operator: 'subtract', result: 999 },
          },
        ],
      });

      await worker.process(job() as never, 'token');

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.writes.header.fixed).toEqual({});
      expect(reconciliation.snapshot.doubt.reasons).toContainEqual({
        code: 'OPERATION_INVALID',
        cause: 'OPERATION_FALSE',
        field: 'subtotal',
        operands: [290, 29],
        operator: 'subtract',
        result: 999,
        value: 261,
      });
    });

    it('does not apply a value that is not the result of its true operation, and records why', async () => {
      doubtful();
      reviewed({
        ...REVIEW,
        fields: { ...REVIEW.fields, header: [{ code: 'subtotal', value: '262' }] },
      });

      await worker.process(job() as never, 'token');

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.writes.header.fixed).toEqual({});
      expect(reconciliation.snapshot.doubt.reasons).toContainEqual(
        expect.objectContaining({
          code: 'OPERATION_INVALID',
          cause: 'VALUE_NOT_RESULT',
          field: 'subtotal',
          value: 262,
        }),
      );
    });

    it('does not apply a numeric value no action names, and records why', async () => {
      doubtful();
      reviewed({ ...REVIEW, actions: [] });

      await worker.process(job() as never, 'token');

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.writes.header.fixed).toEqual({});
      expect(reconciliation.snapshot.doubt.reasons).toContainEqual(
        expect.objectContaining({ cause: 'NO_OPERATION', field: 'subtotal', value: 261 }),
      );
    });

    it('stores the review and a STEP_TWO reading with the fields it replaced in the snapshot', async () => {
      doubtful();
      reviewed();

      await worker.process(job() as never, 'token');

      const [, reconciliation, , record] = writer.main.mock.calls[0]!;
      expect(reconciliation.snapshot.doubt.review).toEqual({
        actions: REVIEW.actions,
        reconciled: true,
        humanReviewReason: null,
        reasonAnswers: [],
        lineTaxCorrections: [],
        removedTaxBreakdowns: [],
      });
      expect(reconciliation.snapshot.readings.at(-1)).toEqual({
        step: 'STEP_TWO',
        ...READING,
        replacedFields: ['subtotal'],
      });
      expect(record).toEqual({
        review: {
          actions: REVIEW.actions,
          reconciled: true,
          humanReviewReason: null,
          reasonAnswers: [],
          lineTaxCorrections: [],
          removedTaxBreakdowns: [],
          rejected: [],
        },
        isSnapshotChanged: true,
        lineTaxWrites: [],
        taxBreakdownRemovals: [],
      });
    });

    it('applies a tax breakdown value to the existing row and lists it in the reading', async () => {
      doubtful({
        current: {
          header: { fixed: { invoiceDate: '2026-10-01', subtotal: 300 }, custom: {} },
          positions: [],
          taxBreakdowns: [
            {
              id: 'brk-1',
              breakdownNumber: 1,
              fixed: { percentage: '21.00', base: '200.00', amount: '35.67' },
            },
          ],
        },
        snapshot: {
          header: { subtotal: 300 },
          positions: [],
          taxBreakdowns: [{ percentage: 21, base: 200, amount: 35.67 }],
        },
      });
      reviewed({
        ...REVIEW,
        fields: {
          header: [],
          lines: [],
          taxBreakdowns: [{ breakdownNumber: 1, fields: [{ code: 'base', value: '169.87' }] }],
        },
        actions: [
          {
            ...REVIEW.actions[0],
            field: 'taxBreakdowns[1].base',
            operation: { operands: [200, 30.13], operator: 'subtract', result: 169.87 },
          },
        ],
      });

      await worker.process(job() as never, 'token');

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.writes.taxBreakdowns).toEqual([
        { breakdownId: 'brk-1', breakdownNumber: 1, fixed: { base: 169.87 } },
      ]);
      expect(reconciliation.snapshot.readings.at(-1).replacedFields).toEqual([
        'taxBreakdowns[1].base',
      ]);
    });

    it('does not apply a tax breakdown value whose operation is false', async () => {
      doubtful({
        current: {
          header: { fixed: { subtotal: 300 }, custom: {} },
          positions: [],
          taxBreakdowns: [{ id: 'brk-1', breakdownNumber: 1, fixed: { base: '200.00' } }],
        },
        snapshot: { header: {}, positions: [], taxBreakdowns: [{ base: 200 }] },
      });
      reviewed({
        ...REVIEW,
        fields: {
          header: [],
          lines: [],
          taxBreakdowns: [{ breakdownNumber: 1, fields: [{ code: 'base', value: '1' }] }],
        },
        actions: [
          {
            ...REVIEW.actions[0],
            field: 'taxBreakdowns[1].base',
            operation: { operands: [200, 30], operator: 'subtract', result: 1 },
          },
        ],
      });

      await worker.process(job() as never, 'token');

      expect(writer.main.mock.calls[0]![1].writes.taxBreakdowns).toEqual([]);
    });

    describe('a line value with a false operation (BR-BPP-PURCHASE-INVOICE-HEADER-081)', () => {
      const withLine = (requestedFields: unknown[] = []) =>
        doubtful(
          {
            current: {
              header: { fixed: { invoiceDate: '2026-10-01', subtotal: 300 }, custom: {} },
              positions: [
                { id: 'pos-1', positionNumber: 1, fixed: { positionTotal: '10.00' }, custom: {} },
              ],
            },
            snapshot: {
              header: { subtotal: 300 },
              positions: [{ position: { positionNumber: 1, positionTotal: 10 } }],
            },
          },
          requestedFields as never,
        );
      const lineReview = (operation: unknown) => ({
        ...REVIEW,
        fields: {
          header: [],
          lines: [{ positionNumber: 1, fields: [{ code: 'positionTotal', value: '99' }] }],
          taxBreakdowns: [],
        },
        actions: [{ ...REVIEW.actions[0], field: 'lines[1].positionTotal', operation }],
      });

      it('applies a line value whose operation is true', async () => {
        withLine();
        reviewed(lineReview({ operands: [90, 9], operator: 'add', result: 99 }));

        await worker.process(job() as never, 'token');

        expect(writer.main.mock.calls[0]![1].writes.positions).toEqual([
          expect.objectContaining({ positionId: 'pos-1', fixed: { positionTotal: 99 } }),
        ]);
      });

      it('does not apply it when the operation is false, and records OPERATION_INVALID', async () => {
        withLine();
        reviewed(lineReview({ operands: [90, 9], operator: 'add', result: 1 }));

        await worker.process(job() as never, 'token');

        const [, reconciliation] = writer.main.mock.calls[0]!;
        expect(reconciliation.writes.positions).toEqual([]);
        expect(reconciliation.snapshot.doubt.reasons).toContainEqual(
          expect.objectContaining({ code: 'OPERATION_INVALID', field: 'lines[1].positionTotal' }),
        );
      });

      it('does not apply the profile answer for that same line field either', async () => {
        withLine([{ ...headerField('positionTotal'), scope: Scope.LINE }]);
        stepTwo.submit.mockResolvedValue({
          status: 'completed',
          answer: {
            header: [],
            lines: [{ positionNumber: 1, fields: [{ code: 'positionTotal', value: '55' }] }],
            review: lineReview({ operands: [90, 9], operator: 'add', result: 1 }),
          },
          reading: READING,
        });

        await worker.process(job() as never, 'token');

        expect(writer.main.mock.calls[0]![1].writes.positions).toEqual([]);
      });
    });

    it('does not apply the profile answer for a header field whose review action was rejected', async () => {
      doubtful({}, [headerField('subtotal')] as never);
      stepTwo.submit.mockResolvedValue({
        status: 'completed',
        answer: {
          header: [{ code: 'subtotal', value: '555' }],
          lines: [],
          review: {
            ...REVIEW,
            actions: [
              {
                ...REVIEW.actions[0],
                operation: { operands: [290, 29], operator: 'subtract', result: 999 },
              },
            ],
          },
        },
        reading: READING,
      });

      await worker.process(job() as never, 'token');

      expect(writer.main.mock.calls[0]![1].writes.header.fixed).toEqual({});
    });

    describe('the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)', () => {
      const reason = { code: 'MODEL_NEEDS_REVIEW', reviewReason: 'The lines do not add up' };
      const answer = (reasonIndex: number, answered = true) => ({
        reasonIndex,
        answered,
        explanation: 'Settled',
      });
      const correction = (to: number | null) => ({
        positionNumber: 1,
        to,
        evidence: 'Cancellation Chg',
      });
      // One line printed at 122.00 with 10 % that the document taxes at 22 %: net 100.00.
      const tax = (percentage: number) => ({
        id: `vat-${percentage}`,
        code: `VAT${percentage}`,
        percentage,
        category: 'STANDARD_VAT',
        administrativeAreaLevel1Id: null,
        fiscalPositionIds: [],
      });
      const lineTax = (overrides: Record<string, unknown> = {}) => ({
        catalog: [tax(22), tax(10)],
        printed: {
          lines: [{ quantity: 1, unitPrice: 122, amount: 122, taxRate: 10 }],
          subtotal: 100,
          total: 122,
          taxes: [{ kind: 'TAX', rate: 22, taxableAmount: 100, taxAmount: 22 }],
        },
        tolerances: { rowAmountTolerance: 0.01, totalAmountTolerance: 0.01 },
        positionTaxes: [{ positionId: 'pos-1', taxes: [{ id: 'pt-1', percentage: 10 }] }],
        ...overrides,
      });
      const snapshotWithPosition = (positionTotal = 122) => ({
        header: { invoiceDate: '2026-10-01', subtotal: 300 },
        positions: [
          {
            position: { positionNumber: 1, unitPrice: 122, subtotal: 122, positionTotal },
            taxes: [{ percentage: 10 }],
          },
        ],
        extraFields: [],
        doubt: { reasons: [reason], review: null },
        readings: [
          { step: 'STEP_ONE', model: 'haiku', promptVersion: 'step-one-v9', replacedFields: [] },
        ],
      });
      const resolvable = (overrides: Record<string, unknown> = {}) =>
        doubtful({
          request: {
            document: {
              content: Buffer.from('%PDF'),
              mediaType: 'application/pdf',
              reference: 'document-1',
            },
            requestedFields: [],
            positions: [
              {
                positionNumber: 1,
                description: 'Flight',
                quantity: 1,
                unitPrice: 122,
                positionTotal: 122,
                taxRate: 10,
              },
            ],
            doubtReview: {
              reasons: [reason],
              stepOneReading: {},
              printedTaxSummary: [],
              catalogTaxPercentages: [10, 22],
            },
          },
          current: {
            header: { fixed: { invoiceDate: '2026-10-01' }, custom: {} },
            positions: [
              { id: 'pos-1', positionNumber: 1, fixed: { positionTotal: '122.00' }, custom: {} },
            ],
          },
          snapshot: snapshotWithPosition(),
          lineTax: lineTax(),
          ...overrides,
        });
      const answerWith = (overrides: Record<string, unknown> = {}) =>
        reviewed({
          ...REVIEW,
          fields: { header: [], lines: [], taxBreakdowns: [] },
          actions: [],
          reasonAnswers: [answer(0)],
          lineTaxCorrections: [correction(22)],
          ...overrides,
        });
      const written = () => writer.main.mock.calls[0]!;

      // BR-BPP-SUPPLIER-DOCUMENT-042: the field read can replace the total of a line too.
      const lineTotalField = {
        scope: Scope.LINE,
        origin: Origin.FIXED,
        code: 'positionTotal',
        dictionaryContext: null,
        profileContext: null,
        admittedValues: [],
        choices: null,
        isRequired: false,
        valueType: 'NUMBER',
      };
      const replacingLineTotal = (value: string, lineTaxCorrections: unknown[] = []) =>
        stepTwo.submit.mockResolvedValue({
          status: 'completed',
          answer: {
            header: [],
            lines: [{ positionNumber: 1, fields: [{ code: 'positionTotal', value }] }],
            review: {
              ...REVIEW,
              fields: { header: [], lines: [], taxBreakdowns: [] },
              actions: [],
              reasonAnswers: [answer(0)],
              lineTaxCorrections,
            },
          },
          reading: READING,
        });
      const positionTaxes = [{ positionId: 'pos-1', taxes: [{ id: 'pt-1', percentage: 10 }] }];

      it('updates the tax amount of the row and of the snapshot when the field read replaces the line total and no correction applies (BR-BPP-SUPPLIER-DOCUMENT-042)', async () => {
        resolvable({ requestedFields: [lineTotalField], positionTaxes });
        replacingLineTotal('200');

        await worker.process(job() as never, 'token');

        const [, reconciliation, , record] = written();
        expect(reconciliation.writes.positions[0].fixed).toEqual({ positionTotal: 200 });
        expect(record.lineTaxWrites).toEqual([
          {
            positionId: 'pos-1',
            positionNumber: 1,
            tax: null,
            columns: null,
            taxAmount: 20,
            taxRowIds: ['pt-1'],
          },
        ]);
        expect(reconciliation.snapshot.positions[0].taxes).toEqual([
          { percentage: 10, amount: 20 },
        ]);
      });

      it('computes the amount of a tax-only correction from the total the field read replaced, not the stored one', async () => {
        resolvable({
          requestedFields: [lineTotalField],
          positionTaxes,
          // Stored total 100 is already the net the printed 122 converts to at 22 %: tax-only.
          current: {
            header: { fixed: { invoiceDate: '2026-10-01' }, custom: {} },
            positions: [
              { id: 'pos-1', positionNumber: 1, fixed: { positionTotal: '100.00' }, custom: {} },
            ],
          },
          snapshot: snapshotWithPosition(100),
        });
        replacingLineTotal('200', [correction(22)]);

        await worker.process(job() as never, 'token');

        const [, reconciliation, , record] = written();
        expect(record.lineTaxWrites).toEqual([
          {
            positionId: 'pos-1',
            positionNumber: 1,
            tax: { from: 10, to: 22 },
            columns: null,
            taxAmount: 44,
            taxRowIds: ['pt-1'],
          },
        ]);
        expect(reconciliation.snapshot.positions[0].taxes).toEqual([
          { percentage: 22, amount: 44 },
        ]);
      });

      it('moves to EXTRACTED with isDoubtResolved and no issue when every reason is answered and the corrections are applied (AC 7)', async () => {
        resolvable();
        answerWith();

        await worker.process(job() as never, 'token');

        expect(sequence).toEqual(['write', 'move:EXTRACTED']);
        const extra = movedWith();
        expect(extra.invoiceChanges).toMatchObject({ isDoubtResolved: true });
        expect(extra.issueChanges).toBeUndefined();
      });

      it('writes the corrected tax and the repeated conversion in the transaction of the move, with the snapshot', async () => {
        resolvable();
        answerWith();

        await worker.process(job() as never, 'token');

        const [, reconciliation, meta, record] = written();
        expect(meta).toBe(txMeta);
        expect(record.lineTaxWrites).toEqual([
          {
            positionId: 'pos-1',
            positionNumber: 1,
            tax: { from: 10, to: 22 },
            columns: {
              unitPrice: 100,
              subtotal: 100,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 100,
            },
            taxAmount: 22,
            taxRowIds: ['pt-1'],
          },
        ]);
        expect(reconciliation.snapshot.positions[0]).toEqual({
          position: {
            positionNumber: 1,
            unitPrice: 100,
            subtotal: 100,
            discountAmount: 0,
            discountPercent: 0,
            positionTotal: 100,
          },
          taxes: [{ percentage: 22, amount: 22 }],
        });
        expect(reconciliation.snapshot.readings.at(-1).replacedFields).toEqual([
          'positions[1].positionTotal',
          'positions[1].taxes',
        ]);
      });

      it('resolves a doubt with a located supplier when the review proposes no correction', async () => {
        resolvable();
        answerWith({ lineTaxCorrections: [] });

        await worker.process(job() as never, 'token');

        expect(sequence).toEqual(['write', 'move:EXTRACTED']);
        expect(written()[3].lineTaxWrites).toEqual([]);
      });

      describe('tax breakdown rows that are not a tax (BR-BPP-PURCHASE-INVOICE-HEADER-086)', () => {
        // Invoice ade28b78: row 3 is the printed line "Non Hotel Sup -626.80 -626.80".
        const removal = (breakdownNumber: number) => ({
          breakdownNumber,
          evidence: 'Non Hotel Sup -626.80 -626.80',
        });
        const storedRow = (id: string, breakdownNumber: number, fixed: object) => ({
          id,
          breakdownNumber,
          fixed,
        });
        const STORED = [
          storedRow('brk-1', 1, { percentage: '10.00', base: '3508.36', amount: '350.84' }),
          storedRow('brk-2', 2, { percentage: '21.00', base: '2345.45', amount: '492.55' }),
          storedRow('brk-3', 3, { percentage: null, base: '-626.80', amount: null }),
        ];
        const STEP_ONE_ROWS = [
          { percentage: 10, base: 3508.36, amount: 350.84 },
          { percentage: 21, base: 2345.45, amount: 492.55 },
          { percentage: null, base: -626.8, amount: null },
        ];
        const withBreakdowns = (stored: unknown[] = STORED, stepOne: unknown[] = STEP_ONE_ROWS) =>
          resolvable({
            current: {
              header: {
                fixed: { invoiceDate: '2026-10-01', subtotal: '5853.81', totalAmount: '6697.20' },
                custom: {},
              },
              positions: [
                { id: 'pos-1', positionNumber: 1, fixed: { positionTotal: '122.00' }, custom: {} },
              ],
              taxBreakdowns: stored,
            },
            snapshot: { ...snapshotWithPosition(), taxBreakdowns: stepOne },
          });

        it('removes the accepted row from the database write and from the snapshot, and resolves the doubt', async () => {
          withBreakdowns();
          answerWith({ lineTaxCorrections: [], removedTaxBreakdowns: [removal(3)] });

          await worker.process(job() as never, 'token');

          const [, reconciliation, , record] = written();
          expect(record.taxBreakdownRemovals).toEqual([
            {
              breakdownId: 'brk-3',
              breakdownNumber: 3,
              evidence: 'Non Hotel Sup -626.80 -626.80',
              values: { percentage: null, base: '-626.80', amount: null },
            },
          ]);
          expect(reconciliation.snapshot.taxBreakdowns).toEqual(STEP_ONE_ROWS.slice(0, 2));
          expect(reconciliation.snapshot.doubt.review.removedTaxBreakdowns).toEqual([removal(3)]);
          expect(record.review.removedTaxBreakdowns).toEqual([removal(3)]);
          expect(sequence).toEqual(['write', 'move:EXTRACTED']);
        });

        it('rejects the whole set when the remaining rows do not match the totals, removing nothing', async () => {
          withBreakdowns();
          // Removing real row 2 leaves bases 3508.36 - 626.80, far from the subtotal.
          answerWith({ lineTaxCorrections: [], removedTaxBreakdowns: [removal(2)] });

          await worker.process(job() as never, 'token');

          const [, reconciliation, , record] = written();
          expect(record.taxBreakdownRemovals).toEqual([]);
          expect(reconciliation.snapshot.taxBreakdowns).toEqual(STEP_ONE_ROWS);
          expect(reconciliation.snapshot.doubt.reasons).toContainEqual(
            expect.objectContaining({
              code: 'TAX_BREAKDOWN_REMOVAL_REJECTED',
              cause: 'TOTALS_MISMATCH',
            }),
          );
          expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
        });

        it('rejects the whole set when a row number does not exist, even if another row is valid', async () => {
          withBreakdowns();
          answerWith({
            lineTaxCorrections: [],
            removedTaxBreakdowns: [removal(3), removal(9)],
          });

          await worker.process(job() as never, 'token');

          const [, reconciliation, , record] = written();
          expect(record.taxBreakdownRemovals).toEqual([]);
          expect(reconciliation.snapshot.taxBreakdowns).toEqual(STEP_ONE_ROWS);
          expect(reconciliation.snapshot.doubt.reasons).toContainEqual(
            expect.objectContaining({
              code: 'TAX_BREAKDOWN_REMOVAL_REJECTED',
              cause: 'UNKNOWN_BREAKDOWN',
            }),
          );
        });

        it('keeps a row a person corrected after step 1', async () => {
          withBreakdowns([
            ...STORED.slice(0, 2),
            storedRow('brk-3', 3, { percentage: null, base: '0.00', amount: null }),
          ]);
          answerWith({ lineTaxCorrections: [], removedTaxBreakdowns: [removal(3)] });

          await worker.process(job() as never, 'token');

          expect(written()[3].taxBreakdownRemovals).toEqual([]);
          expect(written()[1].snapshot.doubt.reasons).toContainEqual(
            expect.objectContaining({ cause: 'HUMAN_CORRECTION' }),
          );
        });

        it('keeps a row a person added: a targeted row with no step 1 counterpart is a human correction', async () => {
          // Same row count as step 1, but the targeted row (number 4) has no step 1 row.
          withBreakdowns([...STORED.slice(0, 2), storedRow('brk-3', 4, STORED[2]!.fixed)]);
          answerWith({ lineTaxCorrections: [], removedTaxBreakdowns: [removal(4)] });

          await worker.process(job() as never, 'token');

          expect(written()[3].taxBreakdownRemovals).toEqual([]);
          expect(written()[1].snapshot.doubt.reasons).toContainEqual(
            expect.objectContaining({
              code: 'TAX_BREAKDOWN_REMOVAL_REJECTED',
              cause: 'HUMAN_CORRECTION',
            }),
          );
        });

        it('rejects the set when a person added a row, as the numbering no longer matches step 1', async () => {
          // Row 3 is untouched and the totals would hold, but a fourth row exists that step 1 never read.
          withBreakdowns([
            ...STORED,
            storedRow('brk-4', 4, { percentage: null, base: null, amount: null }),
          ]);
          answerWith({ lineTaxCorrections: [], removedTaxBreakdowns: [removal(3)] });

          await worker.process(job() as never, 'token');

          expect(written()[3].taxBreakdownRemovals).toEqual([]);
          expect(written()[1].snapshot.doubt.reasons).toContainEqual(
            expect.objectContaining({
              code: 'TAX_BREAKDOWN_REMOVAL_REJECTED',
              cause: 'HUMAN_CORRECTION',
            }),
          );
        });

        it('validates with the values the review corrects in the remaining rows', async () => {
          // Row 1 is stored with a stale base: only its correction makes the bases add up.
          withBreakdowns(
            [
              storedRow('brk-1', 1, { percentage: '10.00', base: '3500.00', amount: '350.84' }),
              ...STORED.slice(1),
            ],
            [{ percentage: 10, base: 3500, amount: 350.84 }, ...STEP_ONE_ROWS.slice(1)],
          );
          answerWith({
            lineTaxCorrections: [],
            removedTaxBreakdowns: [removal(3)],
            fields: {
              header: [],
              lines: [],
              taxBreakdowns: [{ breakdownNumber: 1, fields: [{ code: 'base', value: '3508.36' }] }],
            },
            actions: [
              {
                field: 'taxBreakdowns[1].base',
                kind: 'correct',
                from: '3500',
                to: '3508.36',
                evidence: ['3.508,36'],
                explanation: 'Printed base',
                operation: { operands: [3508.36], operator: 'none', result: 3508.36 },
              },
            ],
          });

          await worker.process(job() as never, 'token');

          expect(written()[3].taxBreakdownRemovals).toHaveLength(1);
          expect(written()[1].writes.taxBreakdowns).toEqual([
            { breakdownId: 'brk-1', breakdownNumber: 1, fixed: { base: 3508.36 } },
          ]);
        });

        it('does nothing when the review removes no row', async () => {
          withBreakdowns();
          answerWith({ lineTaxCorrections: [] });

          await worker.process(job() as never, 'token');

          expect(written()[3].taxBreakdownRemovals).toEqual([]);
          expect(written()[1].snapshot.taxBreakdowns).toEqual(STEP_ONE_ROWS);
        });
      });

      it('keeps the invoice in IN_REVIEW with the reason in view when a reason is not answered (AC 3)', async () => {
        resolvable();
        answerWith({ reasonAnswers: [answer(0, false)], lineTaxCorrections: [] });

        await worker.process(job() as never, 'token');

        expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
        expect(movedWith().issueChanges).toEqual({ add: ['DOUBTFUL_DOCUMENT'] });
        expect(movedWith().invoiceChanges.isDoubtResolved).toBeUndefined();
        expect(written()[1].snapshot.doubt.reasons).toContainEqual({
          code: 'REASON_UNANSWERED',
          reasonIndex: 0,
          askedReason: 'MODEL_NEEDS_REVIEW',
          explanation: 'Settled',
        });
      });

      it('applies nothing and goes to review with the cause when a corrected tax is not in the catalog (AC 4, 5)', async () => {
        resolvable();
        answerWith({ lineTaxCorrections: [correction(13.52)] });

        await worker.process(job() as never, 'token');

        expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
        const [, reconciliation, , record] = written();
        expect(record.lineTaxWrites).toEqual([]);
        expect(reconciliation.snapshot.positions).toEqual(snapshotWithPosition().positions);
        expect(reconciliation.snapshot.doubt.reasons).toContainEqual(
          expect.objectContaining({
            code: 'LINE_TAX_CORRECTION_REJECTED',
            cause: 'TAX_NOT_IN_CATALOG',
          }),
        );
      });

      it('applies no correction and does not resolve the doubt without a supplier (AC 6)', async () => {
        resolvable({ lineTax: lineTax({ catalog: null }) });
        answerWith();

        await worker.process(job() as never, 'token');

        expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
        expect(written()[3].lineTaxWrites).toEqual([]);
        expect(written()[1].snapshot.doubt.reasons).toContainEqual(
          expect.objectContaining({ cause: 'NO_SUPPLIER' }),
        );
      });

      it('does not resolve the doubt without a supplier even when the review proposes nothing and answers everything (AC 6)', async () => {
        resolvable({ lineTax: lineTax({ catalog: null }) });
        answerWith({ lineTaxCorrections: [] });

        await worker.process(job() as never, 'token');

        expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
      });

      it('keeps the correction of a person: the position was changed after step 1 (BR-BPP-PURCHASE-INVOICE-HEADER-081)', async () => {
        resolvable({ snapshot: snapshotWithPosition(130) });
        answerWith();

        await worker.process(job() as never, 'token');

        expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
        expect(written()[3].lineTaxWrites).toEqual([]);
        expect(written()[1].snapshot.doubt.reasons).toContainEqual(
          expect.objectContaining({ cause: 'HUMAN_CORRECTION' }),
        );
      });

      it('does not resolve the doubt when the review did not reconcile', async () => {
        resolvable();
        answerWith({ reconciled: false, humanReviewReason: 'Missing the advance' });

        await worker.process(job() as never, 'token');

        expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
      });

      it('does not resolve the doubt when a numeric value was not backed by its operation', async () => {
        resolvable({
          current: {
            header: { fixed: { invoiceDate: '2026-10-01', subtotal: 300 }, custom: {} },
            positions: [
              { id: 'pos-1', positionNumber: 1, fixed: { positionTotal: '122.00' }, custom: {} },
            ],
          },
        });
        answerWith({
          fields: { header: [{ code: 'subtotal', value: '261' }], lines: [], taxBreakdowns: [] },
          actions: [],
        });

        await worker.process(job() as never, 'token');

        expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
        expect(written()[1].snapshot.doubt.reasons).toContainEqual(
          expect.objectContaining({ code: 'OPERATION_INVALID' }),
        );
      });
    });

    it('reads the profile fields and the review in the one call it makes', async () => {
      doubtful({ requestedFields: [headerField('invoiceDate')] });
      stepTwo.submit.mockResolvedValue({
        status: 'completed',
        answer: {
          header: [{ code: 'invoiceDate', value: '2026-10-02' }],
          lines: [],
          review: REVIEW,
        },
        reading: READING,
      });

      await worker.process(job() as never, 'token');

      expect(stepTwo.submit).toHaveBeenCalledTimes(1);
      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.writes.header.fixed).toEqual({
        invoiceDate: '2026-10-02',
        subtotal: 261,
      });
    });

    it('does not call the model for a doubt already reviewed with no profile field, and still ends in review', async () => {
      doubtful({
        request: {
          document: { content: Buffer.alloc(0), mediaType: '', reference: '' },
          requestedFields: [],
          positions: [],
          doubtReview: null,
        },
      });

      await worker.process(job() as never, 'token');

      expect(stepTwo.submit).not.toHaveBeenCalled();
      expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
      expect(movedWith().issueChanges).toEqual({ add: ['DOUBTFUL_DOCUMENT'] });
      expect(writer.main.mock.calls[0]![3]).toEqual({
        review: null,
        isSnapshotChanged: false,
        lineTaxWrites: [],
        taxBreakdownRemovals: [],
      });
    });

    it('fails, writing nothing, when a review was asked and the answer has none: the retry asks again', async () => {
      doubtful();
      reviewed(null);

      await expect(worker.process(job() as never, 'token')).rejects.toThrow('doubt review');

      expect(writer.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });

    it('drops the batch ref when the collected answer has no review although one was asked, so the retry asks again', async () => {
      doubtful();
      stepTwo.collect.mockResolvedValue({
        status: 'completed',
        answer: { header: [], lines: [], review: null },
      });
      const running = job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] });

      await expect(worker.process(running as never, 'token')).rejects.toThrow('doubt review');

      expect(running.updateData).toHaveBeenCalledWith({
        invoiceId: 'inv-1',
        __requestContext: JOB_ENVELOPE,
      });

      // BullMQ retries with the data the job holds now: a new request, not the same ended batch.
      reviewed();
      const retry = persistedJob(running.updateData.mock.calls[0]![0] as Record<string, unknown>);
      await worker.process(retry as never, 'token');

      expect(stepTwo.collect).toHaveBeenCalledTimes(1);
      expect(stepTwo.submit).toHaveBeenCalledTimes(1);
    });

    it('records the reading of a collected batch the same way', async () => {
      doubtful();
      stepTwo.collect.mockResolvedValue({
        status: 'completed',
        answer: { header: [], lines: [], review: REVIEW },
        reading: { agent: 'invoice-fields', version: '1.0', runId: 'run-3', model: 'batch-model' },
      });

      await worker.process(
        job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] }) as never,
        'token',
      );

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.snapshot.readings.at(-1)).toMatchObject({
        model: 'batch-model',
        runId: 'run-3',
      });
    });
  });

  describe('a non-doubtful invoice', () => {
    // The adapter never sends an ENCRYPTED field to a model, so these answers carry no reading.
    describe('an answer no model read', () => {
      const encrypted = headerField('accessPin', Origin.CUSTOM);
      const unread = () => {
        contextService.main.mockResolvedValue(
          context({
            requestedFields: [{ ...encrypted, valueType: 'ENCRYPTED' }, headerField('invoiceDate')],
            customFields: { 'HEADER:accessPin': { type: 'ENCRYPTED', options: [] } },
          }),
        );
        stepTwo.submit.mockResolvedValue({
          status: 'completed',
          answer: { header: [], lines: [] },
        });
      };

      it('records the ENCRYPTED fields as asked, and only them, so they are not asked again', async () => {
        unread();

        await worker.process(job() as never, 'token');

        const [, reconciliation, , record] = writer.main.mock.calls[0]!;
        expect(reconciliation.snapshot.stepTwo.requested).toEqual([
          { ...ASKED_INVOICE_DATE, origin: Origin.CUSTOM, code: 'accessPin' },
        ]);
        expect(record.isSnapshotChanged).toBe(true);
        expect(reconciliation.entries[0]).toMatchObject({
          code: 'accessPin',
          outcome: 'NOT_FOUND',
          stepOneValue: null,
        });
      });
    });

    it('keeps going to EXTRACTED with a discrepancy, whatever the field: the business table decides', async () => {
      await worker.process(job() as never, 'token');

      expect(sequence).toEqual(['write', 'move:EXTRACTED']);
      expect(movedWith().issueChanges).toBeUndefined();
      expect(movedWith().invoiceChanges.stepTwoDiscrepancies).toHaveLength(1);
      expect(writer.main.mock.calls[0]![3]).toEqual({
        review: null,
        isSnapshotChanged: false,
        lineTaxWrites: [],
        taxBreakdownRemovals: [],
      });
    });

    describe('when the answer carries a review that was not asked (BR-BPP-PURCHASE-INVOICE-HEADER-080)', () => {
      const UNREQUESTED_REVIEW = {
        fields: { header: [{ code: 'totalAmount', value: '999' }], lines: [], taxBreakdowns: [] },
        actions: [
          {
            field: 'totalAmount',
            kind: 'correct',
            from: '300',
            to: '999',
            evidence: ['Total 999.00'],
            explanation: 'Unrequested',
            operation: { operands: [900, 99], operator: 'add', result: 999 },
          },
        ],
        reconciled: true,
        humanReviewReason: null,
        reasonAnswers: [],
        lineTaxCorrections: [],
        removedTaxBreakdowns: [],
      };
      const profileOnly = () =>
        contextService.main.mockResolvedValue(
          context({
            current: {
              header: { fixed: { invoiceDate: '2026-10-01', totalAmount: 300 }, custom: {} },
              positions: [],
            },
          }),
        );

      const expectReviewIgnored = () => {
        const [, reconciliation, , record] = writer.main.mock.calls[0]!;
        expect(reconciliation.writes.header.fixed).not.toHaveProperty('totalAmount');
        expect(reconciliation.snapshot.header.totalAmount).toBeUndefined();
        expect(reconciliation.snapshot.doubt.review).toBeNull();
        expect(record.review).toBeNull();
        expect(sequence).toEqual(['write', 'move:EXTRACTED']);
      };

      it('ignores it on a direct answer: nothing of it is applied or recorded', async () => {
        profileOnly();
        stepTwo.submit.mockResolvedValue({
          status: 'completed',
          answer: { header: [], lines: [], review: UNREQUESTED_REVIEW },
        });

        await worker.process(job() as never, 'token');

        expectReviewIgnored();
      });

      it('ignores it on a collected batch too', async () => {
        profileOnly();
        stepTwo.collect.mockResolvedValue({
          status: 'completed',
          answer: { header: [], lines: [], review: UNREQUESTED_REVIEW },
        });

        await worker.process(
          job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] }) as never,
          'token',
        );

        expectReviewIgnored();
      });
    });
  });

  describe('a direct answer', () => {
    it('builds the request from the persisted context of the invoice and submits it', async () => {
      const built = context();
      contextService.main.mockResolvedValue(built);

      await worker.process(job() as never, 'token');

      expect(contextService.main).toHaveBeenCalledWith('inv-1');
      expect(stepTwo.submit).toHaveBeenCalledWith(built.request);
    });

    it('reconciles the answer, writes it and moves the invoice from EXTENDING to EXTRACTED, in that order', async () => {
      await worker.process(job() as never, 'token');

      expect(sequence).toEqual(['write', 'move:EXTRACTED']);
      const [invoiceId, reconciliation] = writer.main.mock.calls[0]!;
      expect(invoiceId).toBe('inv-1');
      expect(reconciliation.writes.header.fixed).toEqual({ invoiceDate: '2026-10-02' });
      expect(reconciliation.entries[0]).toMatchObject({
        code: 'invoiceDate',
        outcome: 'REPLACED',
        isDiscrepant: true,
      });
    });

    it('writes inside the transaction of the move to EXTRACTED, so the writes and the move commit or roll back together', async () => {
      await worker.process(job() as never, 'token');

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'EXTRACTED',
        undefined,
        expect.any(Function),
        expect.anything(),
      );
      expect(writer.main).toHaveBeenCalledTimes(1);
      expect(writer.main.mock.calls[0]![2]).toBe(txMeta);
    });

    it('with the empty adapter traces every field NOT_FOUND, writes no value and stores an empty discrepancy list', async () => {
      const empty = new BusinessPartnerPortalExtractionStepTwoEmptyService();
      stepTwo.submit.mockImplementation(() => empty.submit());

      await worker.process(job() as never, 'token');

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.entries.map((entry: { outcome: string }) => entry.outcome)).toEqual([
        'NOT_FOUND',
      ]);
      expect(reconciliation.writes.header).toEqual({ fixed: {}, custom: {} });
      expect(movedWith()).toEqual({ invoiceChanges: { stepTwoDiscrepancies: [] } });
    });

    it('stores in the move, replacing the previous list, only the discrepant entries as { scope, origin, code, positionId } with no value, and sets no issue', async () => {
      await worker.process(job() as never, 'token');

      expect(movedWith()).toEqual({
        invoiceChanges: {
          stepTwoDiscrepancies: [
            { scope: Scope.HEADER, origin: Origin.FIXED, code: 'invoiceDate', positionId: null },
          ],
        },
      });
      expect(movedWith().issueChanges).toBeUndefined();
    });

    it('stores the position id of a discrepant line field', async () => {
      contextService.main.mockResolvedValue(
        context({
          requestedFields: [{ ...headerField('description'), scope: Scope.LINE }],
          current: {
            header: { fixed: {}, custom: {} },
            positions: [
              { id: 'p1', positionNumber: 1, fixed: { description: 'Flight' }, custom: {} },
            ],
          },
          snapshot: {
            header: {},
            positions: [{ position: { positionNumber: 1, description: 'Flight' } }],
            extraFields: [],
          },
        }),
      );
      stepTwo.submit.mockResolvedValue({
        status: 'completed',
        answer: {
          header: [],
          lines: [
            { positionNumber: 1, fields: [{ code: 'description', value: 'Flight MAD-BCN' }] },
          ],
        },
      });

      await worker.process(job() as never, 'token');

      expect(movedWith().invoiceChanges.stepTwoDiscrepancies).toEqual([
        { scope: Scope.LINE, origin: Origin.FIXED, code: 'description', positionId: 'p1' },
      ]);
    });

    it('records in the snapshot the requests this run asked, and nothing of the profile it did not ask', async () => {
      stepTwo.submit.mockResolvedValue({
        status: 'completed',
        answer: { header: [], lines: [] },
        reading: READ_BY,
      });

      await worker.process(job() as never, 'token');

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.snapshot.stepTwo).toEqual({ requested: [ASKED_INVOICE_DATE] });
    });

    it('adds the new requests to what an earlier run asked', async () => {
      const earlier = { ...ASKED_INVOICE_DATE, code: 'dueDate' };
      const base = context();
      contextService.main.mockResolvedValue(
        context({ snapshot: { ...base.snapshot, stepTwo: { requested: [earlier] } } }),
      );
      stepTwo.submit.mockResolvedValue({
        status: 'completed',
        answer: { header: [], lines: [] },
        reading: READ_BY,
      });

      await worker.process(job() as never, 'token');

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.snapshot.stepTwo.requested).toEqual([earlier, ASKED_INVOICE_DATE]);
    });

    it('records nothing when it has nothing to ask: no model call, no new request in the snapshot', async () => {
      contextService.main.mockResolvedValue(context({ requestedFields: [] }));

      await worker.process(job() as never, 'token');

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(stepTwo.submit).not.toHaveBeenCalled();
      expect(reconciliation.snapshot.stepTwo).toBeUndefined();
    });

    it('keeps the discrepancies of the fields it did not read and replaces those it read', async () => {
      const unread = {
        scope: Scope.HEADER,
        origin: Origin.CUSTOM,
        code: 'agencyCode',
        positionId: null,
      };
      const readAgain = { ...unread, origin: Origin.FIXED, code: 'invoiceDate' };
      contextService.main.mockResolvedValue(
        context({ stepTwoDiscrepancies: [unread, { ...readAgain, code: 'invoiceDate' }] }),
      );
      stepTwo.submit.mockResolvedValue({
        status: 'completed',
        answer: { header: [{ code: 'invoiceDate', value: '2026-10-01' }], lines: [] },
      });

      await worker.process(job() as never, 'token');

      // The date now equals what the invoice holds: its discrepancy goes; the unread one stays.
      expect(movedWith().invoiceChanges.stepTwoDiscrepancies).toEqual([unread]);
    });

    it('keeps every stored discrepancy when it asks nothing', async () => {
      const stored = {
        scope: Scope.HEADER,
        origin: Origin.CUSTOM,
        code: 'agencyCode',
        positionId: null,
      };
      contextService.main.mockResolvedValue(
        context({ requestedFields: [], stepTwoDiscrepancies: [stored] }),
      );

      await worker.process(job() as never, 'token');

      expect(movedWith().invoiceChanges.stepTwoDiscrepancies).toEqual([stored]);
    });

    it('does not call the model when there is nothing to read, and still moves to EXTRACTED', async () => {
      contextService.main.mockResolvedValue(context({ requestedFields: [] }));

      await worker.process(job() as never, 'token');

      expect(stepTwo.submit).not.toHaveBeenCalled();
      expect(sequence).toEqual(['write', 'move:EXTRACTED']);
    });
  });

  describe('a batch', () => {
    it('defers itself when the batch is pending: it keeps the ref and records no failure', async () => {
      stepTwo.submit.mockResolvedValue({ status: 'pending', ref: 'msgbatch_1' });
      const running = job();

      await expect(worker.process(running as never, 'token-1')).rejects.toBeInstanceOf(
        DelayedError,
      );

      expect(running.updateData).toHaveBeenCalledWith({
        invoiceId: 'inv-1',
        ref: 'msgbatch_1',
        asked: [ASKED_INVOICE_DATE],
        __requestContext: JOB_ENVELOPE,
      });
      expect(running.moveToDelayed).toHaveBeenCalledTimes(1);
      const [timestamp, token] = running.moveToDelayed.mock.calls[0]! as unknown as [
        number,
        string,
      ];
      expect(token).toBe('token-1');
      expect(timestamp).toBeGreaterThan(Date.now());
      expect(sequence).toEqual(['updateData', 'moveToDelayed']);
      expect(writer.main).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });

    it('does not rebuild the context while the batch is pending: it collects first', async () => {
      stepTwo.collect.mockResolvedValue({ status: 'pending', ref: 'msgbatch_1' });

      await expect(
        worker.process(
          job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] }) as never,
          'token',
        ),
      ).rejects.toBeInstanceOf(DelayedError);

      expect(contextService.main).not.toHaveBeenCalled();
    });

    it('builds the context only once the batch result is completed', async () => {
      await worker.process(
        job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] }) as never,
        'token',
      );

      expect(contextService.main).toHaveBeenCalledWith('inv-1');
    });

    it('drops the ref from the job data when collect throws, so the next attempt submits again', async () => {
      stepTwo.collect.mockRejectedValue(new Error('batch ended: expired'));
      const running = job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] });

      await expect(worker.process(running as never, 'token')).rejects.toThrow('batch ended');

      expect(running.updateData).toHaveBeenCalledWith({
        invoiceId: 'inv-1',
        __requestContext: JOB_ENVELOPE,
      });

      // BullMQ retries with the data the job holds now.
      const retry = persistedJob(running.updateData.mock.calls[0]![0] as Record<string, unknown>);
      await worker.process(retry as never, 'token');

      expect(stepTwo.submit).toHaveBeenCalledTimes(1);
      expect(stepTwo.collect).toHaveBeenCalledTimes(1);
    });

    it('completes a deferred job on its second pass from the data the first one persisted', async () => {
      stepTwo.submit.mockResolvedValue({ status: 'pending', ref: 'msgbatch_1' });
      const first = job();

      await expect(worker.process(first as never, 'token')).rejects.toBeInstanceOf(DelayedError);

      const second = persistedJob(first.updateData.mock.calls[0]![0] as Record<string, unknown>);
      await worker.process(second as never, 'token');

      expect(stepTwo.collect).toHaveBeenCalledWith('msgbatch_1');
      expect(sequence.at(-1)).toBe('move:EXTRACTED');
    });

    it('collects with the stored ref on a later pass, without submitting again', async () => {
      await worker.process(
        job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] }) as never,
        'token',
      );

      expect(stepTwo.collect).toHaveBeenCalledWith('msgbatch_1');
      expect(stepTwo.submit).not.toHaveBeenCalled();
      expect(sequence).toEqual(['write', 'move:EXTRACTED']);
    });

    it('keeps what the submit asked in the job data while the batch is still processing', async () => {
      stepTwo.collect.mockResolvedValue({ status: 'pending', ref: 'msgbatch_1' });
      const running = job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] });

      await expect(worker.process(running as never, 'token')).rejects.toBeInstanceOf(DelayedError);

      expect(running.updateData).toHaveBeenCalledWith({
        invoiceId: 'inv-1',
        ref: 'msgbatch_1',
        asked: [ASKED_INVOICE_DATE],
        __requestContext: JOB_ENVELOPE,
      });
    });

    it('records what the submit asked, not the profile as it is when the batch is collected', async () => {
      // A field was added to the profile while the batch waited: the rebuilt context has it, the
      // answer does not, and it must not be recorded as read.
      const added = headerField('dueDate');
      contextService.main.mockResolvedValue(
        context({ requestedFields: [headerField('invoiceDate'), added] }),
      );
      stepTwo.collect.mockResolvedValue({
        status: 'completed',
        answer: { header: [], lines: [] },
        reading: READ_BY,
      });

      await worker.process(
        job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] }) as never,
        'token',
      );

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.snapshot.stepTwo).toEqual({ requested: [ASKED_INVOICE_DATE] });
      expect(reconciliation.entries.map((entry: { code: string }) => entry.code)).toEqual([
        'invoiceDate',
      ]);
    });

    it('reconciles a field whose context changed while the batch waited, and records the request the batch made', async () => {
      stepTwo.collect.mockResolvedValue({
        status: 'completed',
        answer: { header: [{ code: 'invoiceDate', value: '2026-10-02' }], lines: [] },
        reading: READ_BY,
      });
      contextService.main.mockResolvedValue(
        context({ requestedFields: [{ ...headerField('invoiceDate'), profileContext: 'New' }] }),
      );

      await worker.process(
        job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] }) as never,
        'token',
      );

      const [, reconciliation] = writer.main.mock.calls[0]!;
      // The answer is reconciled: the current profile still governs what can be written.
      expect(reconciliation.entries.map((entry: { code: string }) => entry.code)).toEqual([
        'invoiceDate',
      ]);
      // The request recorded is the old one, so the next return to the flow asks the new context.
      expect(reconciliation.snapshot.stepTwo).toEqual({ requested: [ASKED_INVOICE_DATE] });
    });

    it('defers again while the batch is still processing', async () => {
      stepTwo.collect.mockResolvedValue({ status: 'pending', ref: 'msgbatch_1' });

      await expect(
        worker.process(
          job({ invoiceId: 'inv-1', ref: 'msgbatch_1', asked: [ASKED_INVOICE_DATE] }) as never,
          'token',
        ),
      ).rejects.toBeInstanceOf(DelayedError);
      expect(writer.main).not.toHaveBeenCalled();
    });
  });

  describe('a model failure', () => {
    it('propagates, writing nothing, so BullMQ retries it with backoff', async () => {
      stepTwo.submit.mockRejectedValue(new Error('overloaded'));

      await expect(worker.process(job() as never, 'token')).rejects.toThrow('overloaded');

      expect(writer.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('lets an unrecoverable error through, so BullMQ never retries it', async () => {
      stepTwo.submit.mockRejectedValue(
        new BusinessPartnerPortalExtractionStepTwoUnrecoverableError('refused'),
      );

      await expect(worker.process(job() as never, 'token')).rejects.toBeInstanceOf(
        UnrecoverableError,
      );
    });

    it('lets a failure of the write through: the move never committed, so the retry finds the invoice in EXTENDING', async () => {
      writer.main.mockRejectedValue(new Error('connection reset'));

      await expect(worker.process(job() as never, 'token')).rejects.toThrow('connection reset');

      expect(sequence).not.toContain('move:EXTRACTED');
    });

    it('lets a failed move through even though the write ran: both share the transaction, so the retry starts from the untouched data', async () => {
      stateMover.moveTo.mockRejectedValue(new Error('edge rejected'));

      await expect(worker.process(job() as never, 'token')).rejects.toThrow('edge rejected');

      expect(createTraceService.main).not.toHaveBeenCalled();
    });
  });

  describe('the value store rejected the custom values', () => {
    const rejected = () =>
      new BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError('required missing', {
        cause: new BadRequestException('required missing'),
      });

    beforeEach(() => {
      // The writer runs inside the first move and its rejection rolls that move back.
      writer.main.mockRejectedValue(rejected());
      stateMover.moveTo.mockImplementation(
        async (
          _id: string,
          code: string,
          _meta?: unknown,
          inTransaction?: (meta: unknown) => Promise<void>,
        ) => {
          await inTransaction?.(txMeta);
          sequence.push(`move:${code}`);
        },
      );
    });

    it('does not retry: the job completes, with no error for BullMQ to retry', async () => {
      await expect(worker.process(job() as never, 'token')).resolves.toBeUndefined();
    });

    it('records an EXTRACTION_HANDLER_ERROR naming the stage and the reason, inside the transaction of the move', async () => {
      await worker.process(job() as never, 'token');

      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          purchaseInvoiceHeaderId: 'inv-1',
          eventType:
            BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
          accountId: null,
          detail: {
            step: 'EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES',
            error: {
              name: 'BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError',
              message: expect.stringContaining('required missing'),
            },
          },
        }),
        txMeta,
      );
    });

    it('moves the invoice from EXTENDING straight to IN_REVIEW adding EXTENDING_FAILED in one move, without passing through EXTRACTED', async () => {
      await worker.process(job() as never, 'token');

      expect(sequence).toEqual(['trace', 'move:IN_REVIEW']);
      expect(movedWith()).toEqual({ issueChanges: { add: ['EXTENDING_FAILED'] } });
    });

    it('adds DOUBTFUL_DOCUMENT too when the invoice is doubtful and unresolved', async () => {
      doubtReader.main.mockResolvedValue({ isDoubtful: true });
      findInvoiceService.main.mockResolvedValue({
        id: 'inv-1',
        state: { code: 'EXTENDING' },
        isDoubtResolved: false,
      });

      await worker.process(job() as never, 'token');

      expect(movedWith()).toEqual({
        issueChanges: { add: ['EXTENDING_FAILED', 'DOUBTFUL_DOCUMENT'] },
      });
    });

    it('lets the error surface when the move fails: the invoice is still in EXTENDING, so the retry handles it', async () => {
      stateMover.moveTo
        .mockImplementationOnce(async (_id, _code, _meta, inTransaction) => {
          await inTransaction?.(txMeta);
        })
        .mockRejectedValueOnce(new Error('database down'));

      await expect(worker.process(job() as never, 'token')).rejects.toThrow('database down');
    });
  });

  describe('onWorkerFailed', () => {
    const failed = (attemptsMade: number, attempts = 5) => ({
      data: { invoiceId: 'inv-1', __requestContext: JOB_ENVELOPE },
      attemptsMade,
      opts: { attempts },
    });

    it('records the failure inside the context of the job envelope', async () => {
      const contexts: unknown[] = [];
      stateMover.moveTo.mockImplementation(async () => {
        contexts.push({
          correlationId: RequestContext.correlationId,
          actor: RequestContext.actor,
          tenants: [...RequestContext.tenants],
        });
      });

      await worker.onWorkerFailed(failed(5) as never, new Error('overloaded'));

      expect(contexts).toEqual([
        {
          correlationId: 'corr-job',
          actor: { kind: 'account', id: 'account-job' },
          tenants: ['tenant-job'],
        },
      ]);
    });

    it('writes nothing while attempts remain', async () => {
      await worker.onWorkerFailed(failed(2) as never, new Error('overloaded'));

      expect(createTraceService.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });

    it('traces the failure and moves the invoice to IN_REVIEW with EXTENDING_FAILED when the attempts are exhausted', async () => {
      await worker.onWorkerFailed(failed(5) as never, new Error('overloaded'));

      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          purchaseInvoiceHeaderId: 'inv-1',
          eventType:
            BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
          accountId: null,
          detail: { step: 'EXTRACTION_STEP_TWO', error: { name: 'Error', message: 'overloaded' } },
        }),
        txMeta,
      );
      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'IN_REVIEW',
        undefined,
        expect.any(Function),
        { issueChanges: { add: ['EXTENDING_FAILED'] } },
      );
      expect(sequence).toEqual(['trace', 'move:IN_REVIEW']);
    });

    describe('a doubtful invoice (BR-BPP-PURCHASE-INVOICE-HEADER-080)', () => {
      const doubtfulInvoice = (isDoubtResolved: boolean) => {
        doubtReader.main.mockResolvedValue({ isDoubtful: true });
        findInvoiceService.main.mockResolvedValue({
          id: 'inv-1',
          state: { code: 'EXTENDING' },
          isDoubtResolved,
        });
      };

      it('keeps DOUBTFUL_DOCUMENT next to EXTENDING_FAILED, so the review can be accepted', async () => {
        doubtfulInvoice(false);

        await worker.onWorkerFailed(failed(5) as never, new Error('overloaded'));

        expect(stateMover.moveTo).toHaveBeenCalledWith(
          'inv-1',
          'IN_REVIEW',
          undefined,
          expect.any(Function),
          { issueChanges: { add: ['EXTENDING_FAILED', 'DOUBTFUL_DOCUMENT'] } },
        );
      });

      it('adds it on an unrecoverable error too', async () => {
        doubtfulInvoice(false);

        await worker.onWorkerFailed(
          failed(1) as never,
          new BusinessPartnerPortalExtractionStepTwoUnrecoverableError('refused'),
        );

        expect(stateMover.moveTo.mock.calls.at(-1)![4]).toEqual({
          issueChanges: { add: ['EXTENDING_FAILED', 'DOUBTFUL_DOCUMENT'] },
        });
      });

      it('adds nothing but EXTENDING_FAILED once the doubt is resolved', async () => {
        doubtfulInvoice(true);

        await worker.onWorkerFailed(failed(5) as never, new Error('overloaded'));

        expect(stateMover.moveTo.mock.calls.at(-1)![4]).toEqual({
          issueChanges: { add: ['EXTENDING_FAILED'] },
        });
      });
    });

    it('fails at once on an unrecoverable error, whatever the attempts made', async () => {
      await worker.onWorkerFailed(
        failed(1) as never,
        new BusinessPartnerPortalExtractionStepTwoUnrecoverableError('refused'),
      );

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'IN_REVIEW',
        undefined,
        expect.any(Function),
        { issueChanges: { add: ['EXTENDING_FAILED'] } },
      );
    });

    it('leaves an invoice a person moved meanwhile where it is', async () => {
      inState('IN_REVIEW');

      await worker.onWorkerFailed(failed(5) as never, new Error('overloaded'));

      expect(createTraceService.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });

    it('logs instead of throwing when the failure itself cannot be recorded', async () => {
      createTraceService.main.mockRejectedValue(new Error('database down'));

      await expect(
        worker.onWorkerFailed(failed(5) as never, new Error('overloaded')),
      ).resolves.toBeUndefined();
    });

    it('ignores a job that carries no invoice id', async () => {
      await expect(
        worker.onWorkerFailed({ data: {}, attemptsMade: 5, opts: {} } as never, new Error('x')),
      ).resolves.toBeUndefined();

      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });
  });

  describe('request context', () => {
    it('runs the job inside the context of its envelope', async () => {
      const observed: unknown[] = [];
      findInvoiceService.main.mockImplementation(async () => {
        observed.push({
          correlationId: RequestContext.correlationId,
          actor: RequestContext.actor,
          impersonatedBy: RequestContext.impersonatedBy,
          tenants: [...RequestContext.tenants],
        });
        return { id: 'inv-1', state: { code: 'IN_REVIEW' } };
      });

      await worker.process(job() as never, 'token');

      expect(observed).toEqual([
        {
          correlationId: 'corr-job',
          actor: { kind: 'account', id: 'account-job' },
          impersonatedBy: null,
          tenants: ['tenant-job'],
        },
      ]);
    });

    it('rejects a job without envelope before reading the invoice', async () => {
      const { __requestContext: _envelope, ...withoutEnvelope } = job().data;

      await expect(
        worker.process({ ...job(), data: withoutEnvelope } as never, 'token'),
      ).rejects.toThrow(RequestContextEnvelopeMissingError);

      expect(findInvoiceService.main).not.toHaveBeenCalled();
    });
  });
});
