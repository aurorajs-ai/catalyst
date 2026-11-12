import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DelayedError, UnrecoverableError } from 'bullmq';
import { BusinessPartnerPortalExtractionStepTwoContextService } from './business-partner-portal-extraction-step-two-context.service.js';
import { BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError } from './business-partner-portal-extraction-step-two-custom-values-rejected.error.js';
import { BusinessPartnerPortalExtractionStepTwoEmptyService } from './business-partner-portal-extraction-step-two-empty.service.js';
import { BusinessPartnerPortalExtractionStepTwoUnrecoverableError } from './business-partner-portal-extraction-step-two-unrecoverable.error.js';
import { BusinessPartnerPortalExtractionStepTwoWriterService } from './business-partner-portal-extraction-step-two-writer.service.js';
import { BusinessPartnerPortalExtractionStepTwoService } from './business-partner-portal-extraction-step-two.service.js';
import { BusinessPartnerPortalExtractionStepTwoWorker } from './business-partner-portal-extraction-step-two.worker.js';

describe('BusinessPartnerPortalExtractionStepTwoWorker', () => {
  const findInvoiceService = { main: vi.fn() };
  const contextService = { main: vi.fn() };
  const stepTwo = { submit: vi.fn(), collect: vi.fn() };
  const writer = { main: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const txMeta = { repositoryOptions: { transaction: { marker: 'MOVE_TX' } } };
  const createTraceService = { main: vi.fn() };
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
      document: { content: Buffer.from('%PDF'), mediaType: 'application/pdf' },
      requestedFields: [],
      positions: [],
      reconciliation: null,
    },
    requestedFields: [headerField('invoiceDate')],
    current: { header: { fixed: { invoiceDate: '2026-10-01' }, custom: {} }, positions: [] },
    snapshot: {
      header: { invoiceDate: '2026-10-01' },
      positions: [],
      extraFields: [],
    },
    customFields: {},
    isDoubtOpen: false,
    isReconciliationRequested: false,
    reconciledFields: [],
    ...overrides,
  });

  const job = (data: Record<string, unknown> = { invoiceId: 'inv-1' }, opts: object = {}) => ({
    data,
    attemptsMade: 1,
    opts: { attempts: 5, ...opts },
    updateData: vi.fn(async (_data?: Record<string, unknown>) => {
      sequence.push('updateData');
    }),
    moveToDelayed: vi.fn(async () => {
      sequence.push('moveToDelayed');
    }),
  });

  /** The `extra` argument (5th) of the move to EXTRACTED / IN_REVIEW. */
  const movedWith = () => stateMover.moveTo.mock.calls.at(-1)![4];

  const inState = (code: string) =>
    findInvoiceService.main.mockResolvedValue({ id: 'inv-1', state: { code } });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    inState('EXTENDING');
    contextService.main.mockResolvedValue(context());
    stepTwo.submit.mockResolvedValue({
      status: 'completed',
      answer: {
        header: [{ code: 'invoiceDate', value: '2026-10-02' }],
        lines: [],
        reconciliation: null,
      },
      reader: { model: 'claude-fictitious-model', promptVersion: 'step-two-2' },
    });
    stepTwo.collect.mockResolvedValue({
      status: 'completed',
      answer: {
        header: [{ code: 'invoiceDate', value: '2026-10-02' }],
        lines: [],
        reconciliation: null,
      },
      reader: { model: 'claude-fictitious-model', promptVersion: 'step-two-2' },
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

  describe('a doubtful invoice whose doubt is open', () => {
    const totals = { subtotal: 221.21, taxAmount: 40.15, totalAmount: 1535.54 };
    const action = (overrides: Record<string, unknown> = {}) => ({
      field: 'totalAmount',
      kind: 'correct',
      from: 1535.54,
      to: 235.54,
      operation: { operands: [1535.54, 1300], operator: 'subtract', result: 235.54 },
      evidence: ['Advance D24/26 1300.00'],
      explanation: 'Advance already invoiced',
      ...overrides,
    });
    const openDoubt = (overrides: Record<string, unknown> = {}) =>
      contextService.main.mockResolvedValue(
        context({
          requestedFields: [],
          isDoubtOpen: true,
          isReconciliationRequested: true,
          current: { header: { fixed: { ...totals }, custom: {} }, positions: [] },
          snapshot: { header: { ...totals }, positions: [], extraFields: [], doubtReasons: [] },
          ...overrides,
        }),
      );
    const answerWith = (reconciliation: unknown, header: unknown[] = []) =>
      stepTwo.submit.mockResolvedValue({
        status: 'completed',
        answer: { header, lines: [], reconciliation },
        reader: { model: 'claude-fictitious-model', promptVersion: 'step-two-2' },
      });
    const reconciliation = (overrides: Record<string, unknown> = {}) => ({
      actions: [action()],
      reconciled: true,
      humanReviewReason: null,
      values: { totalAmount: 235.54 },
      ...overrides,
    });
    const writtenPlan = () => writer.main.mock.calls[0]!;

    it('asks the model for the reconciliation even with no profile field, and ends in IN_REVIEW holding DOUBTFUL_DOCUMENT', async () => {
      openDoubt();
      answerWith(reconciliation());

      await worker.process(job() as never, 'token');

      expect(stepTwo.submit).toHaveBeenCalledTimes(1);
      expect(sequence).toEqual(['write', 'move:IN_REVIEW']);
      expect(movedWith().issueChanges).toEqual({ add: ['DOUBTFUL_DOCUMENT'] });
    });

    it('applies a valid action to the header columns and to the snapshot, in the transaction of the move', async () => {
      openDoubt();
      answerWith(reconciliation());

      await worker.process(job() as never, 'token');

      const [, plan, meta] = writtenPlan();
      expect(meta).toBe(txMeta);
      expect(plan.writes.header.fixed).toEqual({ totalAmount: 235.54 });
      expect(plan.snapshot.header.totalAmount).toBe(235.54);
    });

    it('hands the writer the actions with the outcome the code decided, the reader and the answered reasons', async () => {
      openDoubt();
      answerWith(
        reconciliation({
          reconciled: false,
          humanReviewReason: 'The tax summary is incomplete',
          actions: [action(), action({ field: 'taxAmount', to: 35.67, operation: null })],
        }),
      );

      await worker.process(job() as never, 'token');

      const run = writtenPlan()[3];
      expect(run.reader).toEqual({ model: 'claude-fictitious-model', promptVersion: 'step-two-2' });
      expect(run.reconciled).toMatchObject({
        reconciled: false,
        humanReviewReason: 'The tax summary is incomplete',
        values: { totalAmount: 235.54 },
      });
      expect(run.reconciled.actions.map((item: { outcome: string }) => item.outcome)).toEqual([
        'APPLIED',
        'INVALID_ARITHMETIC',
      ]);
      expect(writtenPlan()[1].writes.header.fixed).toEqual({ totalAmount: 235.54 });
    });

    it.each([true, false])(
      'ends in IN_REVIEW with DOUBTFUL_DOCUMENT when the model answers reconciled: %s',
      async (reconciled) => {
        openDoubt();
        answerWith(reconciliation({ reconciled }));

        await worker.process(job() as never, 'token');

        expect(stateMover.moveTo.mock.calls.at(-1)![1]).toBe('IN_REVIEW');
        expect(movedWith().issueChanges).toEqual({ add: ['DOUBTFUL_DOCUMENT'] });
        expect(writtenPlan()[1].writes.header.fixed).toEqual({ totalAmount: 235.54 });
      },
    );

    it('does not apply an action whose arithmetic fails, and still ends in review', async () => {
      openDoubt();
      answerWith(
        reconciliation({
          actions: [
            action({
              to: 236.54,
              operation: { operands: [1535.54, 1300], operator: 'subtract', result: 236.54 },
            }),
          ],
        }),
      );

      await worker.process(job() as never, 'token');

      expect(writtenPlan()[1].writes.header.fixed).toEqual({});
      expect(writtenPlan()[1].snapshot.header.totalAmount).toBe(1535.54);
      expect(writtenPlan()[3].reconciled.actions[0].outcome).toBe('INVALID_ARITHMETIC');
    });

    it('keeps a figure a person changed after step 1 (the stored value is compared with the snapshot)', async () => {
      openDoubt({
        current: {
          header: { fixed: { ...totals, totalAmount: '1500.00' }, custom: {} },
          positions: [],
        },
      });
      answerWith(reconciliation());

      await worker.process(job() as never, 'token');

      expect(writtenPlan()[3].reconciled.actions[0].outcome).toBe('KEPT_HUMAN_CORRECTION');
      expect(writtenPlan()[1].writes.header.fixed).toEqual({});
    });

    it('records in the snapshot that the reconciliation was made and which fields were requested, including the profile fields folded into it', async () => {
      openDoubt({
        requestedFields: [headerField('agencyCode', Origin.CUSTOM)],
        reconciledFields: [headerField('totalAmount')],
        snapshot: {
          header: { ...totals },
          positions: [],
          extraFields: [],
          stepTwo: {
            readFields: [{ scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'costCenter' }],
            isReconciled: false,
          },
        },
      });
      answerWith(reconciliation(), [{ code: 'agencyCode', value: 'MAD01' }]);

      await worker.process(job() as never, 'token');

      expect(writtenPlan()[1].snapshot.stepTwo).toEqual({
        readFields: [
          { scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'costCenter' },
          { scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'agencyCode' },
          { scope: Scope.HEADER, origin: Origin.FIXED, code: 'totalAmount' },
        ],
        isReconciled: true,
      });
    });

    it('does not count as reconciled a run whose adapter returned no reconciliation (the empty adapter)', async () => {
      openDoubt();
      const empty = new BusinessPartnerPortalExtractionStepTwoEmptyService();
      stepTwo.submit.mockImplementation(() => empty.submit());

      await worker.process(job() as never, 'token');

      expect(writtenPlan()[1].snapshot.stepTwo.isReconciled).toBe(false);
      expect(writtenPlan()[3].reconciled).toBeNull();
      expect(stateMover.moveTo.mock.calls.at(-1)![1]).toBe('IN_REVIEW');
      expect(writtenPlan()[1].writes.header.fixed).toEqual({});
    });

    it('does not call the model with nothing to ask: doubt open and already reconciled goes to IN_REVIEW with only the move written', async () => {
      openDoubt({
        isReconciliationRequested: false,
        snapshot: {
          header: { ...totals },
          positions: [],
          extraFields: [],
          stepTwo: { readFields: [], isReconciled: true },
        },
      });

      await worker.process(job() as never, 'token');

      expect(stepTwo.submit).not.toHaveBeenCalled();
      expect(writer.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).toHaveBeenCalledWith('inv-1', 'IN_REVIEW', undefined, undefined, {
        issueChanges: { add: ['DOUBTFUL_DOCUMENT'] },
      });
    });

    it('asks only the profile fields, not the reconciliation, once it was made, and keeps isReconciled true', async () => {
      openDoubt({
        isReconciliationRequested: false,
        requestedFields: [headerField('agencyCode', Origin.CUSTOM)],
        snapshot: {
          header: { ...totals },
          positions: [],
          extraFields: [],
          stepTwo: { readFields: [], isReconciled: true },
        },
      });
      answerWith(null, [{ code: 'agencyCode', value: 'MAD01' }]);

      await worker.process(job() as never, 'token');

      expect(writtenPlan()[1].snapshot.stepTwo.isReconciled).toBe(true);
      expect(writtenPlan()[3].reconciled).toBeNull();
      expect(stateMover.moveTo.mock.calls.at(-1)![1]).toBe('IN_REVIEW');
    });

    it('lists as discrepancies only the profile fields, never a reconciled figure', async () => {
      openDoubt({ requestedFields: [headerField('invoiceDate')] });
      contextService.main.mockResolvedValue({
        ...(await contextService.main()),
        current: {
          header: { fixed: { ...totals, invoiceDate: '2026-10-01' }, custom: {} },
          positions: [],
        },
        snapshot: {
          header: { ...totals, invoiceDate: '2026-10-01' },
          positions: [],
          extraFields: [],
        },
      });
      answerWith(reconciliation(), [{ code: 'invoiceDate', value: '2026-10-02' }]);

      await worker.process(job() as never, 'token');

      expect(movedWith().invoiceChanges.stepTwoDiscrepancies).toEqual([
        { scope: Scope.HEADER, origin: Origin.FIXED, code: 'invoiceDate', positionId: null },
      ]);
    });

    it('a failed run writes nothing and leaves the invoice in EXTENDING, so isReconciled stays false', async () => {
      openDoubt();
      stepTwo.submit.mockRejectedValue(new Error('rate limited'));

      await expect(worker.process(job() as never, 'token')).rejects.toThrow('rate limited');

      expect(writer.main).not.toHaveBeenCalled();
      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });
  });

  describe('a non-doubtful invoice', () => {
    it('ends in EXTRACTED with a discrepancy, whatever the field: the business table decides', async () => {
      await worker.process(job() as never, 'token');

      expect(sequence).toEqual(['write', 'move:EXTRACTED']);
      expect(movedWith().issueChanges).toBeUndefined();
      expect(movedWith().invoiceChanges.stepTwoDiscrepancies).toHaveLength(1);
    });

    it('ends in EXTRACTED when the doubt was accepted, even with the document DOUBTFUL', async () => {
      contextService.main.mockResolvedValue(context({ isDoubtOpen: false }));

      await worker.process(job() as never, 'token');

      expect(stateMover.moveTo.mock.calls.at(-1)![1]).toBe('EXTRACTED');
      expect(movedWith().issueChanges).toBeUndefined();
    });

    it('hands the writer the model and the prompt version of the call, and says fields were requested', async () => {
      await worker.process(job() as never, 'token');

      const run = writer.main.mock.calls[0]![3];
      expect(run.reader).toEqual({ model: 'claude-fictitious-model', promptVersion: 'step-two-2' });
      expect(run.hasRequestedFields).toBe(true);
      expect(run.reconciled).toBeNull();
    });

    it('records the requested fields in the snapshot, with isReconciled false', async () => {
      await worker.process(job() as never, 'token');

      expect(writer.main.mock.calls[0]![1].snapshot.stepTwo).toEqual({
        readFields: [{ scope: Scope.HEADER, origin: Origin.FIXED, code: 'invoiceDate' }],
        isReconciled: false,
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
          reconciliation: null,
        },
        reader: { model: 'claude-fictitious-model', promptVersion: 'step-two-2' },
      });

      await worker.process(job() as never, 'token');

      expect(movedWith().invoiceChanges.stepTwoDiscrepancies).toEqual([
        { scope: Scope.LINE, origin: Origin.FIXED, code: 'description', positionId: 'p1' },
      ]);
    });

    it('does not call the model when there is nothing to read, and writes only the move to EXTRACTED', async () => {
      contextService.main.mockResolvedValue(context({ requestedFields: [] }));

      await worker.process(job() as never, 'token');

      expect(stepTwo.submit).not.toHaveBeenCalled();
      expect(writer.main).not.toHaveBeenCalled();
      expect(sequence).toEqual(['move:EXTRACTED']);
      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'EXTRACTED',
        undefined,
        undefined,
        undefined,
      );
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
        askedFields: [{ scope: Scope.HEADER, origin: Origin.FIXED, code: 'invoiceDate' }],
        isReconciliationRequested: false,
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
        worker.process(job({ invoiceId: 'inv-1', ref: 'msgbatch_1' }) as never, 'token'),
      ).rejects.toBeInstanceOf(DelayedError);

      expect(contextService.main).not.toHaveBeenCalled();
    });

    it('builds the context only once the batch result is completed', async () => {
      await worker.process(job({ invoiceId: 'inv-1', ref: 'msgbatch_1' }) as never, 'token');

      expect(contextService.main).toHaveBeenCalledWith('inv-1');
    });

    it('drops the ref from the job data when collect throws, so the next attempt submits again', async () => {
      stepTwo.collect.mockRejectedValue(new Error('batch ended: expired'));
      const running = job({ invoiceId: 'inv-1', ref: 'msgbatch_1' });

      await expect(worker.process(running as never, 'token')).rejects.toThrow('batch ended');

      expect(running.updateData).toHaveBeenCalledWith({ invoiceId: 'inv-1' });

      // BullMQ retries with the data the job holds now.
      const retry = job(running.updateData.mock.calls[0]![0] as Record<string, unknown>);
      await worker.process(retry as never, 'token');

      expect(stepTwo.submit).toHaveBeenCalledTimes(1);
      expect(stepTwo.collect).toHaveBeenCalledTimes(1);
    });

    it('collects with the stored ref on a later pass, without submitting again', async () => {
      await worker.process(job({ invoiceId: 'inv-1', ref: 'msgbatch_1' }) as never, 'token');

      expect(stepTwo.collect).toHaveBeenCalledWith('msgbatch_1');
      expect(stepTwo.submit).not.toHaveBeenCalled();
      expect(sequence).toEqual(['write', 'move:EXTRACTED']);
    });

    it('defers again while the batch is still processing', async () => {
      stepTwo.collect.mockResolvedValue({ status: 'pending', ref: 'msgbatch_1' });

      await expect(
        worker.process(job({ invoiceId: 'inv-1', ref: 'msgbatch_1' }) as never, 'token'),
      ).rejects.toBeInstanceOf(DelayedError);
      expect(writer.main).not.toHaveBeenCalled();
    });

    describe('the fields the batch asked', () => {
      const asked = [{ scope: Scope.HEADER, origin: Origin.FIXED, code: 'invoiceDate' }];
      const batchJob = (extra: Record<string, unknown> = {}) =>
        job({
          invoiceId: 'inv-1',
          ref: 'msgbatch_1',
          askedFields: asked,
          isReconciliationRequested: false,
          ...extra,
        });
      // The profile gained currencyCode while the batch was pending.
      const rebuiltWithExtraField = () =>
        contextService.main.mockResolvedValue(
          context({ requestedFields: [headerField('invoiceDate'), headerField('currencyCode')] }),
        );

      it('records as read only the asked fields, not one the profile gained while pending', async () => {
        rebuiltWithExtraField();

        await worker.process(batchJob() as never, 'token');

        expect(writer.main.mock.calls[0]![1].snapshot.stepTwo.readFields).toEqual(asked);
      });

      it('does not reconcile nor trace NOT_FOUND a field the batch did not ask', async () => {
        rebuiltWithExtraField();

        await worker.process(batchJob() as never, 'token');

        expect(
          writer.main.mock.calls[0]![1].entries.map((entry: { code: string }) => entry.code),
        ).toEqual(['invoiceDate']);
      });

      it('keeps the rebuilt context for a job submitted before the asked fields were stored', async () => {
        rebuiltWithExtraField();

        await worker.process(job({ invoiceId: 'inv-1', ref: 'msgbatch_1' }) as never, 'token');

        expect(
          writer.main.mock.calls[0]![1].snapshot.stepTwo.readFields.map(
            (field: { code: string }) => field.code,
          ),
        ).toEqual(['invoiceDate', 'currencyCode']);
      });

      it('keeps the asked fields when the batch is still processing', async () => {
        stepTwo.collect.mockResolvedValue({ status: 'pending', ref: 'msgbatch_1' });
        const running = batchJob();

        await expect(worker.process(running as never, 'token')).rejects.toBeInstanceOf(
          DelayedError,
        );

        expect(running.updateData).toHaveBeenCalledWith({
          invoiceId: 'inv-1',
          ref: 'msgbatch_1',
          askedFields: asked,
          isReconciliationRequested: false,
        });
      });

      describe('and the reconciliation', () => {
        const totals = { subtotal: 221.21, taxAmount: 40.15, totalAmount: 1535.54 };
        const reconciliationAnswer = () =>
          stepTwo.collect.mockResolvedValue({
            status: 'completed',
            answer: {
              header: [{ code: 'invoiceDate', value: '2026-10-02' }],
              lines: [],
              reconciliation: {
                actions: [
                  {
                    field: 'totalAmount',
                    kind: 'correct',
                    from: 1535.54,
                    to: 235.54,
                    operation: { operands: [1535.54, 1300], operator: 'subtract', result: 235.54 },
                    evidence: ['Advance D24/26 1300.00'],
                    explanation: 'Advance already invoiced',
                  },
                ],
                reconciled: true,
                humanReviewReason: null,
                values: { totalAmount: 235.54 },
              },
            },
            reader: { model: 'claude-fictitious-model', promptVersion: 'step-two-2' },
          });
        // The doubt opened while the batch was pending: the rebuilt context asks the reconciliation.
        const rebuilt = (overrides: Record<string, unknown> = {}) =>
          contextService.main.mockResolvedValue(
            context({
              isDoubtOpen: true,
              isReconciliationRequested: true,
              current: {
                header: { fixed: { invoiceDate: '2026-10-01', ...totals }, custom: {} },
                positions: [],
              },
              snapshot: {
                header: { invoiceDate: '2026-10-01', ...totals },
                positions: [],
                extraFields: [],
                doubtReasons: [],
              },
              ...overrides,
            }),
          );
        const plan = () => writer.main.mock.calls[0]!;

        it('does not apply a reconciliation the batch did not ask, whatever the rebuilt context says', async () => {
          rebuilt();
          reconciliationAnswer();

          await worker.process(batchJob({ isReconciliationRequested: false }) as never, 'token');

          expect(plan()[1].writes.header.fixed).toEqual({ invoiceDate: '2026-10-02' });
          expect(plan()[1].snapshot.header.totalAmount).toBe(1535.54);
          expect(plan()[3].reconciled).toBeNull();
          expect(plan()[1].snapshot.stepTwo.isReconciled).toBe(false);
        });

        it('does not record as read a reconciled field the batch did not ask', async () => {
          rebuilt({ reconciledFields: [headerField('totalAmount')] });

          await worker.process(batchJob({ isReconciliationRequested: false }) as never, 'token');

          expect(plan()[1].snapshot.stepTwo.readFields).toEqual(asked);
        });

        it('evaluates the reconciliation and records its fields as read when the batch asked it', async () => {
          rebuilt({ reconciledFields: [headerField('totalAmount')] });
          reconciliationAnswer();

          await worker.process(batchJob({ isReconciliationRequested: true }) as never, 'token');

          expect(plan()[1].snapshot.stepTwo.readFields).toEqual([
            ...asked,
            { scope: Scope.HEADER, origin: Origin.FIXED, code: 'totalAmount' },
          ]);
          expect(plan()[1].writes.header.fixed.totalAmount).toBe(235.54);
          expect(plan()[3].reconciled.actions[0].outcome).toBe('APPLIED');
          expect(plan()[1].snapshot.stepTwo.isReconciled).toBe(true);
        });
      });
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
      data: { invoiceId: 'inv-1' },
      attemptsMade,
      opts: { attempts },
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
});
