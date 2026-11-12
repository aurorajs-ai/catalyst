export const BUSINESS_PARTNER_PORTAL_INVOICE_OCR_ERROR_CODE = {
  CONFIG_MISSING: 'CONFIG_MISSING',
  CONFIG_INVALID: 'CONFIG_INVALID',
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  MODEL_REFUSED: 'MODEL_REFUSED',
  ANSWER_TRUNCATED: 'ANSWER_TRUNCATED',
  ANSWER_INVALID: 'ANSWER_INVALID',
} as const;

export type BusinessPartnerPortalInvoiceOcrErrorCode =
  (typeof BUSINESS_PARTNER_PORTAL_INVOICE_OCR_ERROR_CODE)[keyof typeof BUSINESS_PARTNER_PORTAL_INVOICE_OCR_ERROR_CODE];

/**
 * The analysis can never succeed as it stands (missing configuration, a refusal, a cut answer, an
 * unreadable document): retrying the same input is pointless, so the consumer fails without
 * retries. Provider-neutral: every adapter of the OCR port reports this failure the same way.
 */
export class BusinessPartnerPortalInvoiceOcrUnrecoverableError extends Error {
  constructor(
    readonly code: BusinessPartnerPortalInvoiceOcrErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'BusinessPartnerPortalInvoiceOcrUnrecoverableError';
  }
}
