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
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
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
  const identificationService = { resume: vi.fn() };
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
    },
    requestedFields: [headerField('invoiceDate')],
    current: { header: { fixed: { invoiceDate: '2026-10-01' }, custom: {} }, positions: [] },
    snapshot: {
      header: { invoiceDate: '2026-10-01', confidence: { invoiceDate: 0.6 } },
      positions: [],
      extraFields: [],
    },
    customFields: {},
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

  const inState = (code: string) =>
    findInvoiceService.main.mockResolvedValue({ id: 'inv-1', state: { code } });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    inState('EXTENSION_IN_PROGRESS');
    contextService.main.mockResolvedValue(context());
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
    identificationService.resume.mockImplementation(async () => {
      sequence.push('resume');
      return { isDeleted: false };
    });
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
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
          useValue: identificationService,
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
    it.each(['EXTRACTED', 'IN_REVIEW', 'EXTENSION_FAILED'])(
      'does nothing when the invoice is in %s: a person may have moved it meanwhile',
      async (code) => {
        inState(code);

        await worker.process(job() as never, 'token');

        expect(contextService.main).not.toHaveBeenCalled();
        expect(stepTwo.submit).not.toHaveBeenCalled();
        expect(writer.main).not.toHaveBeenCalled();
        expect(identificationService.resume).not.toHaveBeenCalled();
      },
    );

    it('does nothing when the invoice no longer exists', async () => {
      findInvoiceService.main.mockResolvedValue(null);

      await worker.process(job() as never, 'token');

      expect(stepTwo.submit).not.toHaveBeenCalled();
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

    it('reconciles the answer, writes it, moves the invoice back to EXTRACTED and resumes the pipeline, in that order', async () => {
      await worker.process(job() as never, 'token');

      expect(sequence).toEqual(['write', 'move:EXTRACTED', 'resume']);
      const [invoiceId, reconciliation] = writer.main.mock.calls[0]!;
      expect(invoiceId).toBe('inv-1');
      expect(reconciliation.writes.header.fixed).toEqual({ invoiceDate: '2026-10-02' });
      expect(reconciliation.entries[0]).toMatchObject({
        code: 'invoiceDate',
        outcome: 'REPLACED',
        isDiscrepant: true,
      });
      // The reads of THIS run travel with the resume: it is the only evaluation that sees them.
      expect(reconciliation.entries.length).toBeGreaterThan(0);
      expect(identificationService.resume).toHaveBeenCalledWith('inv-1', reconciliation.entries);
    });

    it('writes inside the transaction of the move to EXTRACTED, so the writes and the move commit or roll back together', async () => {
      await worker.process(job() as never, 'token');

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'EXTRACTED',
        undefined,
        expect.any(Function),
      );
      expect(writer.main).toHaveBeenCalledTimes(1);
      expect(writer.main.mock.calls[0]![2]).toBe(txMeta);
    });

    it('with the empty adapter traces every field NOT_FOUND, writes no value and resumes', async () => {
      const empty = new BusinessPartnerPortalExtractionStepTwoEmptyService();
      stepTwo.submit.mockImplementation(() => empty.submit());

      await worker.process(job() as never, 'token');

      const [, reconciliation] = writer.main.mock.calls[0]!;
      expect(reconciliation.entries.map((entry: { outcome: string }) => entry.outcome)).toEqual([
        'NOT_FOUND',
      ]);
      expect(reconciliation.writes.header).toEqual({ fixed: {}, custom: {} });
      expect(identificationService.resume).toHaveBeenCalledTimes(1);
    });

    it('does not call the model when there is nothing to read, and still resumes the pipeline', async () => {
      contextService.main.mockResolvedValue(context({ requestedFields: [] }));

      await worker.process(job() as never, 'token');

      expect(stepTwo.submit).not.toHaveBeenCalled();
      expect(sequence).toEqual(['write', 'move:EXTRACTED', 'resume']);
    });
  });

  describe('a batch', () => {
    it('defers itself when the batch is pending: it keeps the ref and records no failure', async () => {
      stepTwo.submit.mockResolvedValue({ status: 'pending', ref: 'msgbatch_1' });
      const running = job();

      await expect(worker.process(running as never, 'token-1')).rejects.toBeInstanceOf(
        DelayedError,
      );

      expect(running.updateData).toHaveBeenCalledWith({ invoiceId: 'inv-1', ref: 'msgbatch_1' });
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
      expect(sequence).toEqual(['write', 'move:EXTRACTED', 'resume']);
    });

    it('defers again while the batch is still processing', async () => {
      stepTwo.collect.mockResolvedValue({ status: 'pending', ref: 'msgbatch_1' });

      await expect(
        worker.process(job({ invoiceId: 'inv-1', ref: 'msgbatch_1' }) as never, 'token'),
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

    it('lets a failure of the write through: the move never committed, so the retry finds the invoice in EXTENSION_IN_PROGRESS', async () => {
      writer.main.mockRejectedValue(new Error('connection reset'));

      await expect(worker.process(job() as never, 'token')).rejects.toThrow('connection reset');

      expect(sequence).not.toContain('move:EXTRACTED');
      expect(identificationService.resume).not.toHaveBeenCalled();
    });

    it('lets a failed move through even though the write ran: both share the transaction, so the retry starts from the untouched data', async () => {
      stateMover.moveTo.mockRejectedValue(new Error('edge rejected'));

      await expect(worker.process(job() as never, 'token')).rejects.toThrow('edge rejected');

      expect(identificationService.resume).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
    });
  });

  describe('the pipeline resume fails after the step 2 data was committed', () => {
    beforeEach(() => {
      identificationService.resume.mockRejectedValue(new Error('rules engine down'));
    });

    it('does not rethrow: a retry would skip an invoice that is no longer in EXTENSION_IN_PROGRESS', async () => {
      await expect(worker.process(job() as never, 'token')).resolves.toBeUndefined();
    });

    it('records an EXTRACTION_HANDLER_ERROR of the resume step with the reason', async () => {
      await worker.process(job() as never, 'token');

      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          purchaseInvoiceHeaderId: 'inv-1',
          eventType:
            BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
          accountId: null,
          detail: {
            step: 'EXTRACTION_STEP_TWO_RESUME',
            error: { name: 'Error', message: 'rules engine down' },
          },
        }),
        txMeta,
      );
    });

    it('moves the invoice to IN_REVIEW, with the trace on the same transaction, after the resume', async () => {
      await worker.process(job() as never, 'token');

      expect(sequence).toEqual(['write', 'move:EXTRACTED', 'trace', 'move:IN_REVIEW']);
    });

    it('logs instead of throwing when the review move itself fails', async () => {
      stateMover.moveTo.mockImplementation(async (_id: string, code: string) => {
        if (code === 'IN_REVIEW') throw new Error('edge rejected');
      });

      await expect(worker.process(job() as never, 'token')).resolves.toBeUndefined();
    });
  });

  describe('the value store rejected the custom values', () => {
    const rejected = () =>
      new BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError('required missing', {
        cause: new BadRequestException('required missing'),
      });

    beforeEach(() => {
      writer.main.mockRejectedValue(rejected());
    });

    it('does not retry: the job completes, with no error for BullMQ to retry', async () => {
      await expect(worker.process(job() as never, 'token')).resolves.toBeUndefined();
    });

    it('records an EXTRACTION_HANDLER_ERROR naming the stage and the reason', async () => {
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

    it('sends the invoice to review, through EXTRACTED because EXTENSION_IN_PROGRESS has no edge to IN_REVIEW', async () => {
      await worker.process(job() as never, 'token');

      expect(sequence).toEqual(['trace', 'move:EXTRACTED', 'move:IN_REVIEW']);
    });

    it('writes the trace inside the transaction of the first move, so a failed move leaves no trace behind', async () => {
      await worker.process(job() as never, 'token');

      expect(stateMover.moveTo).toHaveBeenNthCalledWith(
        2,
        'inv-1',
        'EXTRACTED',
        undefined,
        expect.any(Function),
      );
      expect(createTraceService.main.mock.calls[0]![1]).toBe(txMeta);
    });

    it('lets the error surface when the first move fails: the invoice is still in EXTENSION_IN_PROGRESS, so the retry handles it', async () => {
      // The first move runs the writer, which rejects; the second is the one that carries the trace.
      stateMover.moveTo
        .mockImplementationOnce(async (_id, _code, _meta, inTransaction) => {
          await inTransaction?.(txMeta);
        })
        .mockRejectedValueOnce(new Error('database down'));

      await expect(worker.process(job() as never, 'token')).rejects.toThrow('database down');
    });

    it('does not throw when only the second move fails: EXTRACTED is not a state a retry handles, so the error is logged', async () => {
      stateMover.moveTo.mockImplementation(async (_id: string, code: string) => {
        if (code === 'IN_REVIEW') throw new Error('edge rejected');
      });

      await expect(worker.process(job() as never, 'token')).resolves.toBeUndefined();
    });

    it('stops the pipeline: no resume, so no required check, no business rules and no verdict', async () => {
      await worker.process(job() as never, 'token');

      expect(identificationService.resume).not.toHaveBeenCalled();
    });

    it('does not send the invoice to EXTENSION_FAILED', async () => {
      await worker.process(job() as never, 'token');

      expect(stateMover.moveTo).not.toHaveBeenCalledWith('inv-1', 'EXTENSION_FAILED');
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

    it('traces the failure and moves the invoice to EXTENSION_FAILED when the attempts are exhausted', async () => {
      await worker.onWorkerFailed(failed(5) as never, new Error('overloaded'));

      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          purchaseInvoiceHeaderId: 'inv-1',
          eventType:
            BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
          accountId: null,
          detail: { step: 'EXTRACTION_STEP_TWO', error: { name: 'Error', message: 'overloaded' } },
        }),
        undefined,
      );
      expect(stateMover.moveTo).toHaveBeenCalledWith('inv-1', 'EXTENSION_FAILED');
      expect(sequence).toEqual(['trace', 'move:EXTENSION_FAILED']);
    });

    it('fails at once on an unrecoverable error, whatever the attempts made', async () => {
      await worker.onWorkerFailed(
        failed(1) as never,
        new BusinessPartnerPortalExtractionStepTwoUnrecoverableError('refused'),
      );

      expect(stateMover.moveTo).toHaveBeenCalledWith('inv-1', 'EXTENSION_FAILED');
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
