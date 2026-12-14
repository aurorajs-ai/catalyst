import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { RequestContext } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER } from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE } from '@config/bullmq/index.js';
import { getQueueToken } from '@nestjs/bullmq';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceSendPayloadService } from './business-partner-portal-purchase-invoice-send-payload.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendProducerService } from './business-partner-portal-purchase-invoice-send-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendWorker } from './business-partner-portal-purchase-invoice-send.worker.js';

const JOB_ENVELOPE = {
  correlationId: 'corr-job',
  actor: { kind: 'account', id: 'account-job' },
  impersonatedBy: null,
  tenants: ['tenant-job'],
} as const;

const inContext = <T>(fn: () => T): T =>
  RequestContext.run(
    {
      correlationId: 'corr-producer',
      actor: { kind: 'account', id: 'account-producer' },
      impersonatedBy: null,
      tenants: ['tenant-producer'],
    },
    fn,
  );

/**
 * AC #9 of T-159: an invoice is not sent twice although the job repeats. The producer and the
 * worker are the real ones; only the edges are faked: a queue that keeps BullMQ's rule (adding a
 * job whose id exists is a no-op) and an invoice whose stored state the fake mover really changes.
 */
describe('Purchase invoice sending: idempotency (AC #9)', () => {
  type FakeJob = { id: string; data: { invoiceId: string }; state: 'waiting' | 'completed' };

  const jobs = new Map<string, FakeJob>();
  const queue = {
    getJob: vi.fn(async (id: string) => {
      const job = jobs.get(id);

      return job && { getState: async () => job.state, remove: async () => jobs.delete(id) };
    }),
    add: vi.fn(async (_name: string, data: { invoiceId: string }, { jobId }: { jobId: string }) => {
      if (!jobs.has(jobId)) jobs.set(jobId, { id: jobId, data, state: 'waiting' });
    }),
  };

  let category: string;
  let externalId: string | undefined;
  let traces: unknown[];
  const sender = { send: vi.fn() };
  const payloadService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  let producer: BusinessPartnerPortalPurchaseInvoiceSendProducerService;
  let worker: BusinessPartnerPortalPurchaseInvoiceSendWorker;

  const runWaitingJobs = async () => {
    for (const job of [...jobs.values()].filter(({ state }) => state === 'waiting')) {
      await worker.process(job as never);
      job.state = 'completed';
    }
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    jobs.clear();
    category = 'READY_TO_SEND';
    externalId = undefined;
    traces = [];
    let sent = 0;
    sender.send.mockImplementation(async () => ({ externalId: `btp-id-${++sent}` }));
    payloadService.main.mockResolvedValue({ id: 'inv-1' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceSendProducerService,
        BusinessPartnerPortalPurchaseInvoiceSendWorker,
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE),
          useValue: queue,
        },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: {
            main: async () => ({
              id: 'inv-1',
              legalEntityId: 'le-1',
              state: { category: { code: category } },
            }),
          },
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: {
            main: async (changes: { externalId: string }) => {
              externalId = changes.externalId;
            },
          },
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceSendPayloadService,
          useValue: payloadService,
        },
        { provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER, useValue: sender },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: {
            moveTo: async (
              _id: string,
              code: string,
              _meta?: unknown,
              inTransaction?: (meta: unknown) => Promise<void>,
            ) => {
              await inTransaction?.({});
              category = code === 'SENT' ? 'SENT' : 'ERROR';

              return { invoice: { legalEntityId: 'le-1' } };
            },
          },
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: {
            main: async (trace: unknown) => {
              traces.push(trace);
            },
          },
        },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    producer = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceSendProducerService);
    worker = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceSendWorker);
  });

  it('two enqueues of the same invoice before the job runs call the port exactly once', async () => {
    await inContext(() => producer.enqueue('inv-1'));
    await inContext(() => producer.enqueue('inv-1'));

    expect(jobs.size).toBe(1);

    await runWaitingJobs();

    expect(sender.send).toHaveBeenCalledTimes(1);
    expect(externalId).toBe('btp-id-1');
    expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
  });

  it('a job that runs again after the invoice reached SENT calls nothing and leaves externalId and the trace unchanged', async () => {
    await inContext(() => producer.enqueue('inv-1'));
    await runWaitingJobs();
    const tracesAfterFirstRun = [...traces];

    // A stalled job BullMQ re-delivers: the same job, run once more.
    await worker.process({
      data: { invoiceId: 'inv-1', __requestContext: JOB_ENVELOPE },
    } as never);

    expect(sender.send).toHaveBeenCalledTimes(1);
    expect(externalId).toBe('btp-id-1');
    expect(traces).toStrictEqual(tracesAfterFirstRun);
    expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
  });

  it('a new entry after an ended one is not swallowed by the retained job: it sends again', async () => {
    await inContext(() => producer.enqueue('inv-1'));
    await runWaitingJobs();
    category = 'READY_TO_SEND';

    await inContext(() => producer.enqueue('inv-1'));
    await runWaitingJobs();

    expect(sender.send).toHaveBeenCalledTimes(2);
  });
});
