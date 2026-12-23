import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalExtractionStepTwoFailureIssuesService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-failure-issues.service.js';
import { BusinessPartnerPortalExtractionStepTwoProducerService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/index.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingProducerService } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendProducerService } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.js';
import { DRIZZLE_CONNECTION, RequestContext } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
} from '@config/bullmq/index.js';
import { getQueueToken } from '@nestjs/bullmq';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from './business-partner-portal-purchase-invoice-header-state-mover.service.js';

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

// mover -> state-entered -> producer -> mover: only the real classes can prove DI resolves it.
describe('mover, state-entered and the step 2, processing and send producers (DI cycle)', () => {
  const queue = { add: vi.fn() };
  const sendQueue = { add: vi.fn(), getJob: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const transitioner = { transition: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const repository = { findByIdForUpdate: vi.fn() };
  const processingQueue = { add: vi.fn(), getJob: vi.fn() };

  const compile = async () =>
    await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoProducerService,
        {
          provide: BusinessPartnerPortalExtractionStepTwoFailureIssuesService,
          useValue: { main: vi.fn().mockResolvedValue(['EXTENDING_FAILED']) },
        },
        BusinessPartnerPortalPurchaseInvoiceSendProducerService,
        BusinessPartnerPortalPurchaseInvoiceProcessingProducerService,
        BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
        BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE),
          useValue: queue,
        },
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE),
          useValue: sendQueue,
        },
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE),
          useValue: processingQueue,
        },
        {
          provide: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
          useValue: repository,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: { main: vi.fn() },
        },
        {
          provide: DRIZZLE_CONNECTION,
          useValue: { transaction: async (callback: (tx: unknown) => unknown) => callback({}) },
        },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
        { provide: BusinessPartnerPortalNoticeNotificationService, useValue: { notify: vi.fn() } },
      ],
    }).compile();

  it('resolves, and a failed step 2 enqueue moves the invoice to IN_REVIEW adding EXTENDING_FAILED through the real mover', async () => {
    queue.add.mockRejectedValue(new Error('redis down'));
    createTraceService.main.mockResolvedValue(undefined);
    findByIdService.main.mockResolvedValue({ id: 'inv-1', stateId: 'st-extending' });
    repository.findByIdForUpdate.mockResolvedValue({
      id: 'inv-1',
      stateId: 'st-extending',
      issues: [],
    });
    stateReader.findStateByCode.mockResolvedValue({ id: 'st-in-review' });
    transitioner.transition.mockResolvedValue({
      id: 'st-in-review',
      code: 'IN_REVIEW',
      categoryCode: 'REVIEW',
    });

    const moduleRef = await compile();

    await inContext(() =>
      moduleRef.get(BusinessPartnerPortalExtractionStepTwoProducerService).enqueue('inv-1'),
    );

    expect(stateReader.findStateByCode).toHaveBeenCalledWith(
      expect.any(String),
      'stateId',
      'IN_REVIEW',
    );
    expect(transitioner.transition).toHaveBeenCalledWith(
      expect.any(String),
      'stateId',
      'inv-1',
      'st-extending',
      'st-in-review',
      true,
      null,
      expect.anything(),
    );
  });

  it('a failed send enqueue moves the invoice to ERROR adding SEND_ERP_ERROR and writes the SEND_FAILED trace in the move, through the real mover', async () => {
    sendQueue.getJob.mockResolvedValue(undefined);
    sendQueue.add.mockRejectedValue(new Error('redis down'));
    createTraceService.main.mockResolvedValue(undefined);
    findByIdService.main.mockResolvedValue({ id: 'inv-1', stateId: 'st-ready' });
    repository.findByIdForUpdate.mockResolvedValue({
      id: 'inv-1',
      stateId: 'st-ready',
      issues: [],
    });
    stateReader.findStateByCode.mockResolvedValue({ id: 'st-error' });
    transitioner.transition.mockResolvedValue({
      id: 'st-error',
      code: 'ERROR',
      categoryCode: 'ERROR',
    });
    const moduleRef = await compile();

    await inContext(() =>
      moduleRef.get(BusinessPartnerPortalPurchaseInvoiceSendProducerService).enqueue('inv-1'),
    );

    expect(stateReader.findStateByCode).toHaveBeenCalledWith(
      expect.any(String),
      'stateId',
      'ERROR',
    );
    expect(transitioner.transition).toHaveBeenCalledWith(
      expect.any(String),
      'stateId',
      'inv-1',
      'st-ready',
      'st-error',
      true,
      null,
      expect.anything(),
    );
    expect(createTraceService.main).toHaveBeenCalledWith(
      expect.objectContaining({ detail: expect.objectContaining({ kind: 'ENQUEUE' }) }),
      expect.anything(),
    );
  });

  it('entering EXTRACTED through the real mover enqueues the processing job', async () => {
    processingQueue.getJob.mockResolvedValue(undefined);
    processingQueue.add.mockResolvedValue(undefined);
    findByIdService.main.mockResolvedValue({ id: 'inv-1', stateId: 'st-in-review' });
    stateReader.findStateByCode.mockResolvedValue({ id: 'st-extracted' });
    transitioner.transition.mockResolvedValue({
      id: 'st-extracted',
      code: 'EXTRACTED',
      categoryCode: 'ENTRY',
    });
    const moduleRef = await compile();

    await inContext(() =>
      moduleRef
        .get(BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService)
        .moveTo('inv-1', 'EXTRACTED'),
    );

    expect(processingQueue.add).toHaveBeenCalledWith(
      expect.any(String),
      { invoiceId: 'inv-1', __requestContext: expect.any(Object) },
      { jobId: 'process-inv-1' },
    );
  });
});
