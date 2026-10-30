/** What a confirmed archive returns: where the archive stored the file. */
export interface BusinessPartnerPortalPurchaseInvoiceArchiveAcknowledgement {
  remotePath: string;
}

/**
 * The answer of a connection test. A credential or reachability failure is the ANSWER of the test,
 * not an exception: `errorCode` says why (an archive error code, or `ARCHIVING_DISABLED`).
 */
export interface BusinessPartnerPortalPurchaseInvoiceArchiveConnectionTestResult {
  success: boolean;
  errorCode?: string;
}
