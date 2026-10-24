import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
  type IBusinessPartnerPortalPurchaseInvoiceArchiver,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENT_EVENT,
  type BusinessPartnerPortalPurchaseInvoiceSentEvent,
} from '../purchase-invoice-sending/business-partner-portal-purchase-invoice-sent.event.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveProducerService } from './business-partner-portal-purchase-invoice-archive-producer.service.js';

/**
 * Starts the archive of an invoice the ERP confirmed: it enqueues the archive job when the bound
 * archive adapter is enabled and does nothing otherwise (the invoice then stays in the sent state).
 * The producer never throws, so a queue failure cannot undo the send that already committed.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-058
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceArchiveListener {
  constructor(
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER)
    private readonly archiver: IBusinessPartnerPortalPurchaseInvoiceArchiver,
    private readonly producer: BusinessPartnerPortalPurchaseInvoiceArchiveProducerService,
  ) {}

  @OnEvent(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENT_EVENT)
  async onSent({ invoiceId }: BusinessPartnerPortalPurchaseInvoiceSentEvent): Promise<void> {
    if (!this.archiver.isEnabled) return;

    await this.producer.enqueue(invoiceId);
  }
}
