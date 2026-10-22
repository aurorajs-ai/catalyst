import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { Test } from '@nestjs/testing';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENT_EVENT } from '../purchase-invoice-sending/business-partner-portal-purchase-invoice-sent.event.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveProducerService } from './business-partner-portal-purchase-invoice-archive-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveListener } from './business-partner-portal-purchase-invoice-archive.listener.js';

describe('BusinessPartnerPortalPurchaseInvoiceArchiveListener', () => {
  const producer = { enqueue: vi.fn() };
  const sentEvent = { invoiceId: 'inv-1', legalEntityId: 'le-1', externalId: 'btp-1' };

  const buildListener = async (isEnabled: boolean) => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceArchiveListener,
        {
          provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
          useValue: { isEnabled, archive: vi.fn(), testConnection: vi.fn() },
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceArchiveProducerService,
          useValue: producer,
        },
      ],
    }).compile();

    return moduleRef.get(BusinessPartnerPortalPurchaseInvoiceArchiveListener);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    producer.enqueue.mockResolvedValue(undefined);
  });

  it('enqueues the archive of the invoice when the archive adapter is enabled', async () => {
    const listener = await buildListener(true);

    await listener.onSent(sentEvent);

    expect(producer.enqueue).toHaveBeenCalledTimes(1);
    expect(producer.enqueue).toHaveBeenCalledWith('inv-1');
  });

  it('does nothing when the archive adapter is disabled: the invoice stays in the sent state', async () => {
    const listener = await buildListener(false);

    await listener.onSent(sentEvent);

    expect(producer.enqueue).not.toHaveBeenCalled();
  });

  it('listens to the sent-to-ERP event of the send worker', () => {
    const listeners = Reflect.getMetadata(
      'EVENT_LISTENER_METADATA',
      BusinessPartnerPortalPurchaseInvoiceArchiveListener.prototype.onSent,
    ) as { event: string }[];

    expect(listeners.map(({ event }) => event)).toEqual([
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENT_EVENT,
    ]);
  });
});
