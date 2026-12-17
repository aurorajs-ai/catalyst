import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { RequestContext, RequestContextEnvelopeMissingError } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER,
  BusinessPartnerPortalPurchaseInvoiceSendError,
} from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { UnrecoverableError } from 'bullmq';
import { BusinessPartnerPortalPurchaseInvoiceSendPayloadService } from './business-partner-portal-purchase-invoice-send-payload.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendWorker } from './business-partner-portal-purchase-invoice-send.worker.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENT_EVENT } from './business-partner-portal-purchase-invoice-sent.event.js';

const JOB_ENVELOPE = {
  correlationId: 'corr-job',
  actor: { kind: 'account', id: 'account-job' },
  impersonatedBy: null,
  tenants: ['tenant-job'],
} as const;

describe('BusinessPartnerPortalPurchaseInvoiceSendWorker', () => {
  const findInvoiceService = { main: vi.fn() };
  const updateInvoiceService = { main: vi.fn() };
  const payloadService = { main: vi.fn() };
  const sender = { send: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const txMeta = { repositoryOptions: { transaction: { marker: 'MOVE_TX' } } };
  const payload = { id: 'inv-1', supplierInvoiceNumber: 'F-1' };
  let sequence: string[];
  let worker: BusinessPartnerPortalPurchaseInvoiceSendWorker;

  const job = (data: Record<string, unknown> = { invoiceId: 'inv-1' }, opts: object = {}) => ({
    data: { ...data, __requestContext: JOB_ENVELOPE },
    attemptsMade: 1,
    opts: { attempts: 5, ...opts },
  });

  const inCategory = (category: string) =>
    findInvoiceService.main.mockResolvedValue({
      id: 'inv-1',
      legalEntityId: 'le-1',
      state: { code: 'X', category: { code: category } },
    });

  const rejected = (extra: object = {}) =>
    new BusinessPartnerPortalPurchaseInvoiceSendError('BTP refused the invoice', {
      kind: 'REJECTED',
      messages: [{ messageType: 'E', message: 'Supplier does not exist' }],
      ...extra,
    });
  const transport = (extra: object = {}) =>
    new BusinessPartnerPortalPurchaseInvoiceSendError('Timeout calling BTP', {
      kind: 'TRANSPORT',
      ...extra,
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    inCategory('READY_TO_SEND');
    payloadService.main.mockResolvedValue(payload);
    sender.send.mockImplementation(async () => {
      sequence.push('send');
      return { externalId: 'btp-id-1' };
    });
    updateInvoiceService.main.mockImplementation(async () => {
      sequence.push('update-externalId');
    });
    createTraceService.main.mockImplementation(async () => {
      sequence.push('trace');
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
        return { invoice: { id: 'inv-1', legalEntityId: 'le-1' } };
      },
    );
    eventEmitter.emit.mockImplementation(() => {
      sequence.push('emit');
      return true;
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceSendWorker,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateInvoiceService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceSendPayloadService,
          useValue: payloadService,
        },
        { provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER, useValue: sender },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    worker = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceSendWorker);
  });

  describe('while the invoice is not in a READY_TO_SEND category', () => {
    it.each(['REVIEW', 'SENT', 'ERROR', 'ARCHIVED', 'WAITING'])(
      'in %s it calls no port, writes nothing, moves nothing and emits nothing',
      async (category) => {
        inCategory(category);

        await worker.process(job() as never);

        expect(payloadService.main).not.toHaveBeenCalled();
        expect(sender.send).not.toHaveBeenCalled();
        expect(stateMover.moveTo).not.toHaveBeenCalled();
        expect(createTraceService.main).not.toHaveBeenCalled();
        expect(updateInvoiceService.main).not.toHaveBeenCalled();
        expect(eventEmitter.emit).not.toHaveBeenCalled();
      },
    );

    it('reads the category of the stored state, not a state code', async () => {
      await worker.process(job() as never);

      expect(findInvoiceService.main).toHaveBeenCalledWith('inv-1', {
        relations: { state: { relations: { category: true } } },
      });
    });
  });

  describe('a confirmed send', () => {
    it('sends the snapshot of the invoice once', async () => {
      await worker.process(job() as never);

      expect(payloadService.main).toHaveBeenCalledWith('inv-1');
      expect(sender.send).toHaveBeenCalledTimes(1);
      expect(sender.send).toHaveBeenCalledWith(payload);
    });

    it('moves the invoice to SENT after the call, never before', async () => {
      await worker.process(job() as never);

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'SENT',
        undefined,
        expect.any(Function),
      );
      expect(sequence.indexOf('send')).toBeLessThan(sequence.indexOf('move:SENT'));
    });

    it('writes the acknowledgement in externalId through an id-scoped update inside the transaction of the move', async () => {
      await worker.process(job() as never);

      expect(updateInvoiceService.main).toHaveBeenCalledTimes(1);
      expect(updateInvoiceService.main).toHaveBeenCalledWith(
        { id: 'inv-1', externalId: 'btp-id-1' },
        undefined,
        txMeta,
      );
    });

    it('writes the SENT_TO_ERP trace with the id inside the same transaction', async () => {
      await worker.process(job() as never);

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          purchaseInvoiceHeaderId: 'inv-1',
          eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.SENT_TO_ERP,
          accountId: null,
          detail: { externalId: 'btp-id-1' },
        }),
        txMeta,
      );
      // Both writes happen inside the move: they commit or roll back with it.
      expect(sequence.indexOf('update-externalId')).toBeLessThan(sequence.indexOf('move:SENT'));
      expect(sequence.indexOf('trace')).toBeLessThan(sequence.indexOf('move:SENT'));
    });

    it('keeps the non-error messages of the acknowledgement in the trace', async () => {
      const messages = [{ messageType: 'W', message: 'Check the supplier address' }];
      sender.send.mockResolvedValue({ externalId: 'btp-id-1', messages });

      await worker.process(job() as never);

      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({ detail: { externalId: 'btp-id-1', messages } }),
        txMeta,
      );
    });

    it('emits the sent event with invoice, legal entity and acknowledgement, only after the move committed', async () => {
      await worker.process(job() as never);

      expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        'businessPartnerPortal.purchaseInvoiceHeader.sentToErp',
        { invoiceId: 'inv-1', legalEntityId: 'le-1', externalId: 'btp-id-1' },
      );
      expect(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENT_EVENT).toBe(
        'businessPartnerPortal.purchaseInvoiceHeader.sentToErp',
      );
      expect(sequence.at(-1)).toBe('emit');
      expect(sequence.indexOf('move:SENT')).toBeLessThan(sequence.indexOf('emit'));
    });
  });

  describe('a failed attempt', () => {
    it('rethrows a non-retryable failure of the port as an UnrecoverableError that keeps the failure', async () => {
      const failure = rejected({ httpStatus: 400 });
      sender.send.mockRejectedValue(failure);

      const thrown = await worker.process(job() as never).catch((error: unknown) => error);

      expect(thrown).toBeInstanceOf(UnrecoverableError);
      expect(thrown).toMatchObject({ failure });
    });

    it('rethrows a non-retryable failure of the snapshot build (missing key data) as an UnrecoverableError, without calling the port', async () => {
      payloadService.main.mockRejectedValue(rejected());

      await expect(worker.process(job() as never)).rejects.toBeInstanceOf(UnrecoverableError);
      expect(sender.send).not.toHaveBeenCalled();
    });

    it('rethrows a retryable failure as it is, so BullMQ retries it', async () => {
      const failure = transport({ httpStatus: 503 });
      sender.send.mockRejectedValue(failure);

      const thrown = await worker.process(job() as never).catch((error: unknown) => error);

      expect(thrown).toBe(failure);
      expect(thrown).not.toBeInstanceOf(UnrecoverableError);
    });

    it('rethrows an unexpected error as it is: the retry calls the port again and gets the same acknowledgement', async () => {
      const failure = new Error('database down');
      stateMover.moveTo.mockRejectedValue(failure);

      await expect(worker.process(job() as never)).rejects.toBe(failure);
    });

    it.each([
      ['the port rejects', () => sender.send.mockRejectedValue(rejected())],
      ['the port fails to reach the target', () => sender.send.mockRejectedValue(transport())],
      ['the move fails', () => stateMover.moveTo.mockRejectedValue(new Error('rolled back'))],
    ])('emits no sent event when %s', async (_name, arrange) => {
      arrange();

      await worker.process(job() as never).catch(() => undefined);

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('moves nothing and writes nothing itself: the invoice stays ready until onWorkerFailed decides', async () => {
      sender.send.mockRejectedValue(transport());

      await worker.process(job() as never).catch(() => undefined);

      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
    });
  });

  describe('onWorkerFailed', () => {
    const exhaustedJob = () => job({ invoiceId: 'inv-1' }, { attempts: 5 }) as never;
    const lastAttempt = () => ({ ...job(), attemptsMade: 5 }) as never;

    it('records the failure inside the context of the job envelope', async () => {
      inCategory('READY_TO_SEND');
      const contexts: unknown[] = [];
      stateMover.moveTo.mockImplementation(async () => {
        contexts.push({
          correlationId: RequestContext.correlationId,
          actor: RequestContext.actor,
          tenants: [...RequestContext.tenants],
        });
      });

      await worker.onWorkerFailed(lastAttempt(), transport());

      expect(contexts).toEqual([
        {
          correlationId: 'corr-job',
          actor: { kind: 'account', id: 'account-job' },
          tenants: ['tenant-job'],
        },
      ]);
    });

    it('does nothing while attempts remain for a retryable failure', async () => {
      await worker.onWorkerFailed(exhaustedJob(), transport());

      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('moves the invoice to ERROR adding SEND_ERP_ERROR with the SEND_FAILED trace in the same transaction when the attempts are exhausted', async () => {
      await worker.onWorkerFailed(lastAttempt(), transport({ httpStatus: 503 }));

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'ERROR',
        undefined,
        expect.any(Function),
        { issueChanges: { add: ['SEND_ERP_ERROR'] } },
      );
      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          purchaseInvoiceHeaderId: 'inv-1',
          eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.SEND_FAILED,
          accountId: null,
          detail: {
            kind: 'TRANSPORT',
            httpStatus: 503,
            error: {
              name: 'BusinessPartnerPortalPurchaseInvoiceSendError',
              message: 'Timeout calling BTP',
            },
          },
        }),
        txMeta,
      );
    });

    it('moves to ERROR with SEND_ERP_ERROR at once on an unrecoverable failure, with kind, status and the messages of the target system', async () => {
      const failure = rejected({ httpStatus: 200 });
      sender.send.mockRejectedValue(failure);
      const thrown = await worker.process(job() as never).catch((error: unknown) => error);

      await worker.onWorkerFailed(job() as never, thrown as Error);

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'ERROR',
        undefined,
        expect.any(Function),
        { issueChanges: { add: ['SEND_ERP_ERROR'] } },
      );
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          detail: {
            kind: 'REJECTED',
            httpStatus: 200,
            messages: [{ messageType: 'E', message: 'Supplier does not exist' }],
            error: {
              name: 'BusinessPartnerPortalPurchaseInvoiceSendError',
              message: 'BTP refused the invoice',
            },
          },
        }),
        txMeta,
      );
    });

    it('records an unexpected error of the last attempt as a TRANSPORT failure', async () => {
      await worker.onWorkerFailed(lastAttempt(), new Error('database down'));

      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          detail: { kind: 'TRANSPORT', error: { name: 'Error', message: 'database down' } },
        }),
        txMeta,
      );
    });

    it.each(['SENT', 'ERROR', 'REVIEW', 'ARCHIVED'])(
      'records nothing when the invoice is already in category %s',
      async (category) => {
        inCategory(category);

        await worker.onWorkerFailed(lastAttempt(), transport());

        expect(stateMover.moveTo).not.toHaveBeenCalled();
        expect(createTraceService.main).not.toHaveBeenCalled();
      },
    );

    it('does not throw when the write fails: it runs inside a worker event listener', async () => {
      stateMover.moveTo.mockRejectedValue(new Error('database down'));

      await expect(worker.onWorkerFailed(lastAttempt(), transport())).resolves.toBeUndefined();
    });

    it('does nothing for a job without invoice id', async () => {
      await worker.onWorkerFailed({ ...job({}), attemptsMade: 5 } as never, transport());
      await worker.onWorkerFailed(undefined, transport());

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
        return { id: 'inv-1', state: { category: { code: 'SENT' } } };
      });

      await worker.process(job() as never);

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

      await expect(worker.process({ ...job(), data: withoutEnvelope } as never)).rejects.toThrow(
        RequestContextEnvelopeMissingError,
      );

      expect(findInvoiceService.main).not.toHaveBeenCalled();
    });
  });
});
