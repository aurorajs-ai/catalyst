/**
 * The request can never succeed as sent (a provider limit, an unsupported option): retrying the
 * same input is pointless, so the caller treats it as a configuration problem, not a transient failure.
 */
export class BusinessPartnerPortalInvoiceOcrInvalidRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BusinessPartnerPortalInvoiceOcrInvalidRequestError';
  }
}
