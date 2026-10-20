/** One message the target system answered, as it reported it. */
export interface BusinessPartnerPortalPurchaseInvoiceSendMessage {
  messageType: string;
  message: string;
}

/** What a confirmed send returns: the id the target system gave the invoice. */
export interface BusinessPartnerPortalPurchaseInvoiceSendAcknowledgement {
  externalId: string;
  /** Non-error messages the target system answered, kept in the trace. */
  messages?: BusinessPartnerPortalPurchaseInvoiceSendMessage[];
}
