import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalExtractionStepTwoProducerService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import { BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE } from '@config/bullmq/index.js';
import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from './business-partner-portal-purchase-invoice-header-state-mover.service.js';

// mover -> state-entered -> producer -> mover: only the real classes can prove DI resolves it.
describe('mover, state-entered and step 2 producer (DI cycle)', () => {
  const queue = { add: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const transitioner = { transition: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };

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

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoProducerService,
        BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
        BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE),
          useValue: queue,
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
});
