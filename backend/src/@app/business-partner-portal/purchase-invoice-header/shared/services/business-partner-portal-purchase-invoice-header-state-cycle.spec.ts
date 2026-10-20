import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalExtractionStepTwoProducerService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/index.js';
import { BusinessPartnerPortalPurchaseInvoiceSendProducerService } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
} from '@config/bullmq/index.js';
import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from './business-partner-portal-purchase-invoice-header-state-mover.service.js';

// mover -> state-entered -> producer -> mover: only the real classes can prove DI resolves it.
describe('mover, state-entered and the step 2 and send producers (DI cycle)', () => {
  const queue = { add: vi.fn() };
  const sendQueue = { add: vi.fn(), getJob: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const transitioner = { transition: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };

  const compile = async () =>
    await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoProducerService,
        BusinessPartnerPortalPurchaseInvoiceSendProducerService,
        BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
        BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE),
          useValue: queue,
        },
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE),
          useValue: sendQueue,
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

  it('resolves, and a failed enqueue moves the invoice to EXTENSION_FAILED through the real mover', async () => {
    queue.add.mockRejectedValue(new Error('redis down'));
    createTraceService.main.mockResolvedValue(undefined);
    findByIdService.main.mockResolvedValue({ id: 'inv-1', stateId: 'st-in-progress' });
    stateReader.findStateByCode.mockResolvedValue({ id: 'st-failed' });
    transitioner.transition.mockResolvedValue({
      id: 'st-failed',
      code: 'EXTENSION_FAILED',
      categoryCode: 'REVIEW',
    });

    const moduleRef = await compile();

    await moduleRef.get(BusinessPartnerPortalExtractionStepTwoProducerService).enqueue('inv-1');

    expect(stateReader.findStateByCode).toHaveBeenCalledWith(
      expect.any(String),
      'EXTENSION_FAILED',
    );
    expect(transitioner.transition).toHaveBeenCalledWith(
      expect.any(String),
      'inv-1',
      'st-in-progress',
      'st-failed',
      true,
      null,
      expect.anything(),
    );
  });

  it('a failed send enqueue moves the invoice to SEND_ERROR and writes the SEND_FAILED trace in the move, through the real mover', async () => {
    sendQueue.getJob.mockResolvedValue(undefined);
    sendQueue.add.mockRejectedValue(new Error('redis down'));
    createTraceService.main.mockResolvedValue(undefined);
    findByIdService.main.mockResolvedValue({ id: 'inv-1', stateId: 'st-ready' });
    stateReader.findStateByCode.mockResolvedValue({ id: 'st-send-error' });
    transitioner.transition.mockResolvedValue({
      id: 'st-send-error',
      code: 'SEND_ERROR',
      categoryCode: 'ERROR',
    });
    const moduleRef = await compile();

    await moduleRef.get(BusinessPartnerPortalPurchaseInvoiceSendProducerService).enqueue('inv-1');

    expect(stateReader.findStateByCode).toHaveBeenCalledWith(expect.any(String), 'SEND_ERROR');
    expect(transitioner.transition).toHaveBeenCalledWith(
      expect.any(String),
      'inv-1',
      'st-ready',
      'st-send-error',
      true,
      null,
      expect.anything(),
    );
    expect(createTraceService.main).toHaveBeenCalledWith(
      expect.objectContaining({ detail: expect.objectContaining({ kind: 'ENQUEUE' }) }),
      expect.anything(),
    );
  });
});
