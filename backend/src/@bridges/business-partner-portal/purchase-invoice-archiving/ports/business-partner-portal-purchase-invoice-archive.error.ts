export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE = {
  /** The legal entity lacks (part of) its archive configuration. */
  CONFIGURATION_INCOMPLETE: 'CONFIGURATION_INCOMPLETE',
  /** The archive refused the stored credentials or presented an untrusted key, or this server cannot decrypt them. */
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  /** The archive could not be reached; a later attempt can succeed. */
  CONNECTION_FAILED: 'CONNECTION_FAILED',
  /** The archive was reached but the file was not stored; a later attempt can succeed. */
  UPLOAD_FAILED: 'UPLOAD_FAILED',
} as const;

export type BusinessPartnerPortalPurchaseInvoiceArchiveErrorCode =
  (typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE)[keyof typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE];

export interface BusinessPartnerPortalPurchaseInvoiceArchiveErrorOptions {
  code: BusinessPartnerPortalPurchaseInvoiceArchiveErrorCode;
}

/**
 * The only failure an archive port raises. It says whether a retry can help and whether the cause is
 * the legal entity configuration (the portal then sends the incomplete-configuration notice), and
 * knows nothing of the queue. The message is written to the trace, so an adapter never puts a
 * credential, a host secret or a path of the file in it.
 */
export class BusinessPartnerPortalPurchaseInvoiceArchiveError extends Error {
  readonly code: BusinessPartnerPortalPurchaseInvoiceArchiveErrorCode;

  constructor(message: string, { code }: BusinessPartnerPortalPurchaseInvoiceArchiveErrorOptions) {
    super(message);
    this.name = 'BusinessPartnerPortalPurchaseInvoiceArchiveError';
    this.code = code;
  }

  /** A configuration problem a person must fix: a retry would only repeat the answer. */
  get isConfigurationError(): boolean {
    return (
      this.code ===
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE.CONFIGURATION_INCOMPLETE ||
      this.code === BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE.INVALID_CREDENTIALS
    );
  }

  get isRetryable(): boolean {
    return !this.isConfigurationError;
  }
}
