import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.js';
import {
  DRIZZLE_CONNECTION,
  RequestContext,
  RequestContextEnvelopeMissingError,
} from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
  BusinessPartnerPortalPurchaseInvoiceArchiveError,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE as CODE,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { UnrecoverableError } from 'bullmq';
import { BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService } from './business-partner-portal-purchase-invoice-archive-notice-guard.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchivePayloadService } from './business-partner-portal-purchase-invoice-archive-payload.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveWorker } from './business-partner-portal-purchase-invoice-archive.worker.js';

const JOB_ENVELOPE = {
  correlationId: 'corr-job',
  actor: { kind: 'account', id: 'account-job' },
  impersonatedBy: null,
  tenants: ['tenant-job'],
} as const;

describe('BusinessPartnerPortalPurchaseInvoiceArchiveWorker', () => {
  const findInvoiceService = { main: vi.fn() };
  const payloadService = { main: vi.fn() };
  const archiver = { isEnabled: true, archive: vi.fn(), testConnection: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const updateInvoiceService = { main: vi.fn() };
  const tx = { marker: 'FAILURE_TX' };
  const db = { transaction: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const noticeService = { notify: vi.fn() };
  const noticeGuard = { tryAcquire: vi.fn(), release: vi.fn() };
  const txMeta = { repositoryOptions: { transaction: { marker: 'MOVE_TX' } } };
  const payload = { invoiceId: 'inv-1', supplierInvoiceNumber: 'F-1' };
  let sequence: string[];
  let worker: BusinessPartnerPortalPurchaseInvoiceArchiveWorker;

  const job = (data: Record<string, unknown> = { invoiceId: 'inv-1' }, opts: object = {}) => ({
    data: { ...data, __requestContext: JOB_ENVELOPE },
    attemptsMade: 1,
    opts: { attempts: 5, ...opts },
  });

  const inCategory = (category: string, issues: string[] = []) =>
    findInvoiceService.main.mockResolvedValue({
      id: 'inv-1',
      issues,
      invoiceNumber: '2026/000001',
      legalEntityId: 'le-1',
      supplierLegalName: 'Acme Supplies',
      supplierTin: 'B123',
      invoiceDate: '2026-10-15',
      totalAmount: '110.00',
      currencyCode: 'EUR',
      state: { code: 'X', category: { code: category } },
    });

  const archiveError = (code: (typeof CODE)[keyof typeof CODE], message = 'archive refused') =>
    new BusinessPartnerPortalPurchaseInvoiceArchiveError(message, { code });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    inCategory('SENT');
    payloadService.main.mockResolvedValue(payload);
    archiver.archive.mockImplementation(async () => {
      sequence.push('archive');
      return { remotePath: '/archive/2026/10/S-1/1000/F-1_inv-1.pdf' };
    });
    createTraceService.main.mockImplementation(async () => {
      sequence.push('trace');
    });
    noticeService.notify.mockResolvedValue(undefined);
    updateInvoiceService.main.mockImplementation(async () => {
      sequence.push('issues');
    });
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      sequence.push('begin');
      const result = await callback(tx);
      sequence.push('commit');
      return result;
    });
    noticeGuard.tryAcquire.mockResolvedValue(true);
    noticeGuard.release.mockResolvedValue(undefined);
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

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceArchiveWorker,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceArchivePayloadService,
          useValue: payloadService,
        },
        { provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER, useValue: archiver },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateInvoiceService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: BusinessPartnerPortalNoticeNotificationService, useValue: noticeService },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService,
          useValue: noticeGuard,
        },
      ],
    }).compile();

    worker = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceArchiveWorker);
  });

  describe('while the invoice is not in the SENT category', () => {
    it.each(['REVIEW', 'READY_TO_SEND', 'ERROR', 'ARCHIVED', 'WAITING'])(
      'in %s it reads no file, calls no port, writes nothing and moves nothing',
      async (category) => {
        inCategory(category);

        await worker.process(job() as never);

        expect(payloadService.main).not.toHaveBeenCalled();
        expect(archiver.archive).not.toHaveBeenCalled();
        expect(stateMover.moveTo).not.toHaveBeenCalled();
        expect(createTraceService.main).not.toHaveBeenCalled();
        expect(noticeService.notify).not.toHaveBeenCalled();
      },
    );

    it('reads the category of the stored state with the supplier, the legal entity and the payment method', async () => {
      await worker.process(job() as never);

      expect(findInvoiceService.main).toHaveBeenCalledWith('inv-1', {
        relations: {
          state: { relations: { category: true } },
          businessPartner: true,
          legalEntity: true,
          paymentMethod: true,
        },
      });
    });
  });

  describe('a confirmed archive', () => {
    it('archives the payload built from the stored invoice, once', async () => {
      await worker.process(job() as never);

      expect(payloadService.main).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'inv-1', invoiceDate: '2026-10-15' }),
      );
      expect(archiver.archive).toHaveBeenCalledTimes(1);
      expect(archiver.archive).toHaveBeenCalledWith(payload);
    });

    it('moves the invoice to ARCHIVED after the upload, never before, clearing ARCHIVE_FAILED in the same move', async () => {
      await worker.process(job() as never);

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'ARCHIVED',
        undefined,
        expect.any(Function),
        { issueChanges: { remove: ['ARCHIVE_FAILED'] } },
      );
      expect(sequence.indexOf('archive')).toBeLessThan(sequence.indexOf('move:ARCHIVED'));
    });

    it('writes the ARCHIVED trace with the remote path inside the transaction of the move', async () => {
      await worker.process(job() as never);

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          purchaseInvoiceHeaderId: 'inv-1',
          eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.ARCHIVED,
          accountId: null,
          detail: { remotePath: '/archive/2026/10/S-1/1000/F-1_inv-1.pdf' },
        }),
        txMeta,
      );
      expect(sequence.indexOf('trace')).toBeLessThan(sequence.indexOf('move:ARCHIVED'));
    });

    it('sends no notice', async () => {
      await worker.process(job() as never);

      expect(noticeService.notify).not.toHaveBeenCalled();
    });
  });

  describe('a failed attempt', () => {
    it('lets an error of the payload build through as it is (an unrecoverable one stays unrecoverable)', async () => {
      const failure = new UnrecoverableError('the invoice has no invoiceDate');
      payloadService.main.mockRejectedValue(failure);

      await expect(worker.process(job() as never)).rejects.toBe(failure);
      expect(archiver.archive).not.toHaveBeenCalled();
    });

    it.each([CODE.CONFIGURATION_INCOMPLETE, CODE.INVALID_CREDENTIALS, CODE.HOST_KEY_MISMATCH])(
      'a %s failure sends the incomplete-configuration notice with the invoice and fails the job at once',
      async (code) => {
        const failure = archiveError(code);
        archiver.archive.mockRejectedValue(failure);

        const thrown = await worker.process(job() as never).catch((error: unknown) => error);

        expect(thrown).toBeInstanceOf(UnrecoverableError);
        expect(thrown).toMatchObject({ failure });
        expect(noticeService.notify).toHaveBeenCalledTimes(1);
        expect(noticeService.notify).toHaveBeenCalledWith({
          legalEntityId: 'le-1',
          noticeType: 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
          invoice: {
            id: 'inv-1',
            invoiceNumber: '2026/000001',
            supplierLegalName: 'Acme Supplies',
            supplierTin: 'B123',
            invoiceDate: '2026-10-15',
            totalAmount: 110,
            currencyCode: 'EUR',
          },
        });
      },
    );

    it.each([CODE.CONFIGURATION_INCOMPLETE, CODE.INVALID_CREDENTIALS, CODE.HOST_KEY_MISMATCH])(
      'a %s failure reserves the notice of the legal entity before sending it',
      async (code) => {
        archiver.archive.mockRejectedValue(archiveError(code));

        await worker.process(job() as never).catch(() => undefined);

        expect(noticeGuard.tryAcquire).toHaveBeenCalledWith('le-1');
      },
    );

    it('sends no second notice while the notice of the legal entity was already sent today, but still fails the job at once', async () => {
      noticeGuard.tryAcquire.mockResolvedValue(false);
      archiver.archive.mockRejectedValue(archiveError(CODE.CONFIGURATION_INCOMPLETE));

      await expect(worker.process(job() as never)).rejects.toBeInstanceOf(UnrecoverableError);
      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it('still writes the ARCHIVE_FAILED trace of an invoice whose notice was suppressed', async () => {
      noticeGuard.tryAcquire.mockResolvedValue(false);
      archiver.archive.mockRejectedValue(archiveError(CODE.CONFIGURATION_INCOMPLETE));
      const thrown = (await worker
        .process(job() as never)
        .catch((error: unknown) => error)) as Error;

      await worker.onWorkerFailed(job() as never, thrown);

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it('releases the reservation when the notice cannot be sent, so the next failure tries again', async () => {
      vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      archiver.archive.mockRejectedValue(archiveError(CODE.INVALID_CREDENTIALS));
      noticeService.notify.mockRejectedValue(new Error('smtp down'));

      await worker.process(job() as never).catch(() => undefined);

      expect(noticeGuard.release).toHaveBeenCalledWith('le-1');
    });

    it('sends no notice, and reserves nothing, for an invoice without legal entity', async () => {
      findInvoiceService.main.mockResolvedValue({
        id: 'inv-1',
        legalEntityId: null,
        state: { code: 'X', category: { code: 'SENT' } },
      });
      archiver.archive.mockRejectedValue(archiveError(CODE.CONFIGURATION_INCOMPLETE));

      await worker.process(job() as never).catch(() => undefined);

      expect(noticeGuard.tryAcquire).not.toHaveBeenCalled();
      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it.each([CODE.CONNECTION_FAILED, CODE.UPLOAD_FAILED])(
      'a %s failure is rethrown as it is, so BullMQ retries it, and sends no notice',
      async (code) => {
        const failure = archiveError(code);
        archiver.archive.mockRejectedValue(failure);

        const thrown = await worker.process(job() as never).catch((error: unknown) => error);

        expect(thrown).toBe(failure);
        expect(thrown).not.toBeInstanceOf(UnrecoverableError);
        expect(noticeService.notify).not.toHaveBeenCalled();
      },
    );

    it('still fails the job at once when the notice cannot be sent', async () => {
      archiver.archive.mockRejectedValue(archiveError(CODE.INVALID_CREDENTIALS));
      noticeService.notify.mockRejectedValue(new Error('smtp down'));

      await expect(worker.process(job() as never)).rejects.toBeInstanceOf(UnrecoverableError);
    });

    it('rethrows an unexpected error of the move as it is: the retry uploads the same path again', async () => {
      const failure = new Error('database down');
      stateMover.moveTo.mockRejectedValue(failure);

      await expect(worker.process(job() as never)).rejects.toBe(failure);
    });

    it('never deletes anything and never moves the invoice itself when the archive fails', async () => {
      archiver.archive.mockRejectedValue(archiveError(CODE.CONNECTION_FAILED));

      await worker.process(job() as never).catch(() => undefined);

      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
    });
  });

  describe('onWorkerFailed', () => {
    const lastAttempt = () => ({ ...job(), attemptsMade: 5 }) as never;

    it('records the failure inside the context of the job envelope', async () => {
      const contexts: unknown[] = [];
      createTraceService.main.mockImplementation(async () => {
        contexts.push({
          correlationId: RequestContext.correlationId,
          actor: RequestContext.actor,
          tenants: [...RequestContext.tenants],
        });
      });

      await worker.onWorkerFailed(lastAttempt(), archiveError(CODE.UPLOAD_FAILED));

      expect(contexts).toEqual([
        {
          correlationId: 'corr-job',
          actor: { kind: 'account', id: 'account-job' },
          tenants: ['tenant-job'],
        },
      ]);
    });

    it('does nothing while attempts remain for a retryable failure', async () => {
      await worker.onWorkerFailed(
        job({ invoiceId: 'inv-1' }, { attempts: 5 }) as never,
        archiveError(CODE.CONNECTION_FAILED),
      );

      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('writes an ARCHIVE_FAILED trace of kind TRANSPORT and moves nothing when the attempts are exhausted: the invoice stays in SENT', async () => {
      await worker.onWorkerFailed(
        lastAttempt(),
        archiveError(CODE.UPLOAD_FAILED, 'Could not store the file'),
      );

      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main.mock.calls[0]![0]).toMatchObject({
        purchaseInvoiceHeaderId: 'inv-1',
        eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.ARCHIVE_FAILED,
        accountId: null,
        detail: {
          kind: 'TRANSPORT',
          code: 'UPLOAD_FAILED',
          error: {
            name: 'BusinessPartnerPortalPurchaseInvoiceArchiveError',
            message: 'Could not store the file',
          },
        },
      });
    });

    it('sets ARCHIVE_FAILED with the trace in ONE transaction, keeping the issues the invoice holds', async () => {
      inCategory('SENT', ['TAX_ERROR']);

      await worker.onWorkerFailed(lastAttempt(), archiveError(CODE.UPLOAD_FAILED));

      expect(sequence).toEqual(['begin', 'trace', 'issues', 'commit']);
      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(createTraceService.main.mock.calls[0]![1]).toEqual({
        repositoryOptions: { transaction: tx },
      });
      expect(updateInvoiceService.main).toHaveBeenCalledWith(
        { id: 'inv-1', issues: ['TAX_ERROR', 'ARCHIVE_FAILED'] },
        undefined,
        { repositoryOptions: { transaction: tx } },
      );
    });

    it('does not duplicate ARCHIVE_FAILED when a later retry fails again', async () => {
      inCategory('SENT', ['ARCHIVE_FAILED']);

      await worker.onWorkerFailed(lastAttempt(), archiveError(CODE.UPLOAD_FAILED));

      expect(updateInvoiceService.main.mock.calls[0]![0].issues).toEqual(['ARCHIVE_FAILED']);
    });

    it('sets the issue and writes the trace together or not at all: a failed trace write sets no issue', async () => {
      createTraceService.main.mockRejectedValue(new Error('database down'));

      await worker.onWorkerFailed(lastAttempt(), archiveError(CODE.UPLOAD_FAILED));

      expect(updateInvoiceService.main).not.toHaveBeenCalled();
    });

    it('writes the trace at once on a configuration failure, with kind CONFIGURATION and the port code', async () => {
      archiver.archive.mockRejectedValue(archiveError(CODE.INVALID_CREDENTIALS, 'Login refused'));
      const thrown = await worker.process(job() as never).catch((error: unknown) => error);

      await worker.onWorkerFailed(job() as never, thrown as Error);

      expect(createTraceService.main.mock.calls[0]![0]).toMatchObject({
        eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.ARCHIVE_FAILED,
        detail: {
          kind: 'CONFIGURATION',
          code: 'INVALID_CREDENTIALS',
          error: {
            name: 'BusinessPartnerPortalPurchaseInvoiceArchiveError',
            message: 'Login refused',
          },
        },
      });
    });

    it('writes the trace at once on an unrecoverable error that is not a port failure, with kind DATA', async () => {
      await worker.onWorkerFailed(
        job() as never,
        new UnrecoverableError('Purchase invoice inv-1 has no invoiceDate'),
      );

      expect(createTraceService.main.mock.calls[0]![0]).toMatchObject({
        detail: {
          kind: 'DATA',
          error: {
            name: 'UnrecoverableError',
            message: 'Purchase invoice inv-1 has no invoiceDate',
          },
        },
      });
    });

    it('records an unexpected error of the last attempt as a TRANSPORT failure without code', async () => {
      await worker.onWorkerFailed(lastAttempt(), new Error('database down'));

      expect(createTraceService.main.mock.calls[0]![0]).toMatchObject({
        detail: { kind: 'TRANSPORT', error: { name: 'Error', message: 'database down' } },
      });
    });

    it.each(['READY_TO_SEND', 'ERROR', 'REVIEW', 'ARCHIVED'])(
      'records nothing when the invoice is no longer in the SENT category (%s)',
      async (category) => {
        inCategory(category);

        await worker.onWorkerFailed(lastAttempt(), archiveError(CODE.UPLOAD_FAILED));

        expect(createTraceService.main).not.toHaveBeenCalled();
      },
    );

    it('does not throw when the trace cannot be written: it runs inside a worker event listener', async () => {
      createTraceService.main.mockRejectedValue(new Error('database down'));

      await expect(
        worker.onWorkerFailed(lastAttempt(), archiveError(CODE.UPLOAD_FAILED)),
      ).resolves.toBeUndefined();
    });

    it('does nothing for a job without invoice id', async () => {
      await worker.onWorkerFailed({ ...job({}), attemptsMade: 5 } as never, new Error('x'));
      await worker.onWorkerFailed(undefined, new Error('x'));

      expect(createTraceService.main).not.toHaveBeenCalled();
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
        return { id: 'inv-1', state: { category: { code: 'REVIEW' } } };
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
