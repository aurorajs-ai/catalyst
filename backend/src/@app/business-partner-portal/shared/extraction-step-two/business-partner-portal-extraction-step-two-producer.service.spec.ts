import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { RequestContext, RequestContextNotOpenError } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE } from '@config/bullmq/index.js';
import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionStepTwoFailureIssuesService } from './business-partner-portal-extraction-step-two-failure-issues.service.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_JOB_NAME,
  BusinessPartnerPortalExtractionStepTwoProducerService,
} from './business-partner-portal-extraction-step-two-producer.service.js';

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

describe('BusinessPartnerPortalExtractionStepTwoProducerService', () => {
  const NOW = new Date('2026-10-18T10:00:00.000Z');
  const queue = { add: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const failureIssues = { main: vi.fn() };
  let service: BusinessPartnerPortalExtractionStepTwoProducerService;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    queue.add.mockResolvedValue(undefined);
    createTraceService.main.mockResolvedValue(undefined);
    stateMover.moveTo.mockResolvedValue(undefined);
    failureIssues.main.mockResolvedValue(['EXTENDING_FAILED']);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoProducerService,
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE),
          useValue: queue,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        {
          provide: BusinessPartnerPortalExtractionStepTwoFailureIssuesService,
          useValue: failureIssues,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionStepTwoProducerService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('enqueues one job carrying only the invoice id, with the instant in the job id', async () => {
    await inContext(() => service.enqueue('inv-1'));

    expect(queue.add).toHaveBeenCalledTimes(1);
    const [name, payload, options] = queue.add.mock.calls[0]!;
    expect(name).toBe(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_JOB_NAME);
    expect(payload).toStrictEqual({ invoiceId: 'inv-1', __requestContext: expect.any(Object) });
    expect(options.jobId).toBe(`inv-1-${NOW.getTime()}`);
  });

  it('never puts a colon in the job id: BullMQ forbids it', async () => {
    await inContext(() => service.enqueue('inv-1'));

    expect(queue.add.mock.calls[0]![2].jobId).not.toContain(':');
  });

  it('gives a reprocess of the same invoice a different job id, so a retained completed job cannot swallow it', async () => {
    await inContext(() => service.enqueue('inv-1'));
    vi.setSystemTime(new Date(NOW.getTime() + 1000));
    await inContext(() => service.enqueue('inv-1'));

    expect(queue.add.mock.calls[0]![2].jobId).not.toBe(queue.add.mock.calls[1]![2].jobId);
  });

  it('writes nothing and moves nothing when the enqueue succeeds', async () => {
    await inContext(() => service.enqueue('inv-1'));

    expect(createTraceService.main).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  describe('a failed enqueue', () => {
    beforeEach(() => {
      queue.add.mockRejectedValue(new Error('redis down'));
    });

    it('is traced as an EXTRACTION_HANDLER_ERROR of the enqueue step, with the error', async () => {
      await inContext(() => service.enqueue('inv-1'));

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          purchaseInvoiceHeaderId: 'inv-1',
          eventType:
            BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
          accountId: null,
          detail: {
            step: 'EXTRACTION_STEP_TWO_ENQUEUE',
            error: { name: 'Error', message: 'redis down' },
          },
        }),
      );
    });

    it('moves the invoice to IN_REVIEW adding EXTENDING_FAILED, so the stuck invoice is visible and can repeat step 2', async () => {
      await inContext(() => service.enqueue('inv-1'));

      expect(stateMover.moveTo).toHaveBeenCalledWith('inv-1', 'IN_REVIEW', undefined, undefined, {
        issueChanges: { add: ['EXTENDING_FAILED'] },
      });
    });

    it('adds the issues of a failed step 2, DOUBTFUL_DOCUMENT included for an unresolved doubtful invoice (BR-BPP-PURCHASE-INVOICE-HEADER-080)', async () => {
      failureIssues.main.mockResolvedValue(['EXTENDING_FAILED', 'DOUBTFUL_DOCUMENT']);

      await inContext(() => service.enqueue('inv-1'));

      expect(failureIssues.main).toHaveBeenCalledWith('inv-1');
      expect(stateMover.moveTo).toHaveBeenCalledWith('inv-1', 'IN_REVIEW', undefined, undefined, {
        issueChanges: { add: ['EXTENDING_FAILED', 'DOUBTFUL_DOCUMENT'] },
      });
    });

    it('traces before it moves', async () => {
      const sequence: string[] = [];
      createTraceService.main.mockImplementation(async () => {
        sequence.push('trace');
      });
      stateMover.moveTo.mockImplementation(async () => {
        sequence.push('move');
      });

      await inContext(() => service.enqueue('inv-1'));

      expect(sequence).toEqual(['trace', 'move']);
    });

    it('does not throw, even when the compensation fails too: the caller already committed', async () => {
      createTraceService.main.mockRejectedValue(new Error('database down'));

      await expect(inContext(() => service.enqueue('inv-1'))).resolves.toBeUndefined();
    });
  });

  describe('request context envelope', () => {
    it('carries the producer context in the job data under __requestContext', async () => {
      await inContext(() => service.enqueue('inv-1'));

      expect(queue.add).toHaveBeenCalledTimes(1);
      expect(queue.add.mock.calls[0]![1]).toMatchObject({
        invoiceId: 'inv-1',
        __requestContext: {
          correlationId: 'corr-producer',
          actor: { kind: 'account', id: 'account-producer' },
          impersonatedBy: null,
          tenants: ['tenant-producer'],
        },
      });
    });

    it('throws outside a context and adds no job', async () => {
      await expect(service.enqueue('inv-1')).rejects.toThrow(RequestContextNotOpenError);

      expect(queue.add).not.toHaveBeenCalled();
    });
  });
});
