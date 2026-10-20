import type { BusinessPartnerPortalPurchaseInvoiceSendAcknowledgement } from './business-partner-portal-purchase-invoice-send-acknowledgement.types.js';
import type { BusinessPartnerPortalPurchaseInvoiceSendPayload } from './business-partner-portal-purchase-invoice-send-payload.types.js';

/**
 * Consumer-side port: sends ONE purchase invoice that reached a ready state to the ERP of the
 * installation. It returns the acknowledgement (the external id) or throws
 * `BusinessPartnerPortalPurchaseInvoiceSendError`, which says whether a retry can help. The
 * adapter is chosen by code in `@config/business-partner-portal`.
 */
export interface IBusinessPartnerPortalPurchaseInvoiceSender {
  send(
    invoice: BusinessPartnerPortalPurchaseInvoiceSendPayload,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceSendAcknowledgement>;
}
