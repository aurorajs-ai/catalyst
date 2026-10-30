import {
  BusinessPartnerPortalPurchaseInvoiceArchiveError,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE as CODE,
  type BusinessPartnerPortalPurchaseInvoiceArchiveErrorCode,
} from './business-partner-portal-purchase-invoice-archive.error.js';

describe('BusinessPartnerPortalPurchaseInvoiceArchiveError', () => {
  it.each([
    [CODE.CONFIGURATION_INCOMPLETE, true, false],
    [CODE.INVALID_CREDENTIALS, true, false],
    [CODE.HOST_KEY_MISMATCH, true, false],
    [CODE.CONNECTION_FAILED, false, true],
    [CODE.UPLOAD_FAILED, false, true],
  ] satisfies [BusinessPartnerPortalPurchaseInvoiceArchiveErrorCode, boolean, boolean][])(
    '%s: isConfigurationError=%s, isRetryable=%s',
    (code, isConfigurationError, isRetryable) => {
      const error = new BusinessPartnerPortalPurchaseInvoiceArchiveError('boom', { code });

      expect(error.isConfigurationError).toBe(isConfigurationError);
      expect(error.isRetryable).toBe(isRetryable);
    },
  );

  it('keeps the code and the message, and is an Error', () => {
    const error = new BusinessPartnerPortalPurchaseInvoiceArchiveError('Host unreachable', {
      code: CODE.CONNECTION_FAILED,
    });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('BusinessPartnerPortalPurchaseInvoiceArchiveError');
    expect(error.code).toBe(CODE.CONNECTION_FAILED);
    expect(error.message).toBe('Host unreachable');
  });
});
