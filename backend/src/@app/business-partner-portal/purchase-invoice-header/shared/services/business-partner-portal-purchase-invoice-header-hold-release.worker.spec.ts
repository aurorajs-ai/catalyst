import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/index.js';
import { RequestContext, RequestContextEnvelopeMissingError } from '@aurorajs.dev/core-back';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker } from './business-partner-portal-purchase-invoice-header-hold-release.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService } from './business-partner-portal-purchase-invoice-header-hold-releaser.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from './business-partner-portal-purchase-invoice-header-state-mover.service.js';

const JOB_ENVELOPE = {
  correlationId: 'corr-job',
  actor: { kind: 'account', id: 'account-job' },
  impersonatedBy: null,
  tenants: ['tenant-job'],
} as const;

// The worker runs the REAL releaser over a fake store, so the double-release guard is the one under test.
describe('BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker', () => {
  const INVOICE_ID = 'invoice-1';
  const HELD_ID = 'state-held';
  const READY_ID = 'state-ready';

  let stored: Record<string, unknown>;
  const findByIdService = { main: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const stateMover = { main: vi.fn() };
  const noticeService = { notify: vi.fn() };
  let worker: BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker;
  let releaser: BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService;

  beforeEach(async () => {
    vi.clearAllMocks();
    stored = {
      id: INVOICE_ID,
      stateId: HELD_ID,
      legalEntityId: 'legal-entity-1',
      invoiceNumber: 'PINV-1',
      totalAmount: 100,
    };
    findByIdService.main.mockImplementation(async () => ({ ...stored }));
    stateReader.findStateByCode.mockImplementation(
      async (_entityType: string, _field: string, code: string) => ({
        id: code === 'BLOCKED' ? HELD_ID : READY_ID,
        code,
      }),
    );
    // The mover persists the new state, as the real one does in its transaction.
    stateMover.main.mockImplementation(async ({ toStateId }: { toStateId: string }) => {
      stored.stateId = toStateId;
      return { invoice: { ...stored } };
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker,
        BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        { provide: BusinessPartnerPortalNoticeNotificationService, useValue: noticeService },
      ],
    }).compile();

    worker = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker);
    releaser = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService);
  });

  it('process() releases the invoice of the job in AUTOMATIC mode and emits HOLD_RELEASED', async () => {
    await worker.process({
      data: { invoiceId: INVOICE_ID, __requestContext: JOB_ENVELOPE },
    } as never);

    expect(stateMover.main).toHaveBeenCalledWith(
      expect.objectContaining({ invoiceId: INVOICE_ID, toStateId: READY_ID, isAutomatic: true }),
    );
    expect(noticeService.notify).toHaveBeenCalledTimes(1);
    expect(noticeService.notify).toHaveBeenCalledWith(
      expect.objectContaining({ noticeType: 'HOLD_RELEASED' }),
    );
  });

  it('does not release twice: an invoice released by hand before the job fires is left alone (criterion 4)', async () => {
    await releaser.main({ invoiceId: INVOICE_ID, isAutomatic: false });
    expect(stored.stateId).toBe(READY_ID);
    expect(stateMover.main).toHaveBeenCalledTimes(1);
    expect(noticeService.notify).toHaveBeenCalledTimes(1);

    await worker.release(INVOICE_ID);

    expect(stateMover.main).toHaveBeenCalledTimes(1);
    expect(noticeService.notify).toHaveBeenCalledTimes(1);
  });

  it('releases once and skips the second run of the same job (retry after a partial success)', async () => {
    await worker.release(INVOICE_ID);
    await worker.release(INVOICE_ID);

    expect(stateMover.main).toHaveBeenCalledTimes(1);
    expect(noticeService.notify).toHaveBeenCalledTimes(1);
  });

  it('fails the job when the release fails, so BullMQ retries it', async () => {
    stateMover.main.mockRejectedValue(new Error('database down'));

    await expect(worker.release(INVOICE_ID)).rejects.toThrow('database down');
    expect(noticeService.notify).not.toHaveBeenCalled();
  });

  describe('request context', () => {
    it('runs the release inside the context of the job envelope', async () => {
      const observed: unknown[] = [];
      stateMover.main.mockImplementation(async ({ toStateId }: { toStateId: string }) => {
        observed.push({
          correlationId: RequestContext.correlationId,
          actor: RequestContext.actor,
          tenants: [...RequestContext.tenants],
        });
        stored.stateId = toStateId;
        return { invoice: { ...stored } };
      });

      await worker.process({
        data: { invoiceId: INVOICE_ID, __requestContext: JOB_ENVELOPE },
      } as never);

      expect(observed).toEqual([
        {
          correlationId: 'corr-job',
          actor: { kind: 'account', id: 'account-job' },
          tenants: ['tenant-job'],
        },
      ]);
    });

    it('rejects a job without envelope and releases nothing', async () => {
      await expect(worker.process({ data: { invoiceId: INVOICE_ID } } as never)).rejects.toThrow(
        RequestContextEnvelopeMissingError,
      );

      expect(stateMover.main).not.toHaveBeenCalled();
      expect(stored.stateId).toBe(HELD_ID);
    });
  });
});
