/**
 * Consumer-side port over the queue of records the SAP delta pull extracts: the supplier
 * projection reads the rows of its business object and reports the outcome of each one. The DTO is
 * the minimal shape the consumer reads, not the `sap-integration` model (Anti-Corruption Layer).
 */
export interface BusinessPartnerPortalSapPullRecord {
  id: string;
  /** Extraction order of the row within the queue; a higher value is a newer extraction. */
  rowId: number;
  businessObjectCode: string;
  /** Value of the source key field, e.g. the BusinessPartner number. */
  sapKey: string;
  /** Raw OData record exactly as SAP returned it. */
  payload: unknown;
  /** Failed attempts so far. */
  attempts: number;
}

export interface IBusinessPartnerPortalSapPullQueue {
  /**
   * Rows of the business object the consumer has to process: the pending ones, plus the failed
   * ones that are still retryable (`attempts` below the `maxAttempts` of the source), in extraction
   * order (`rowId` ascending). The same key can appear in several rows.
   */
  findProcessable(businessObjectCode: string): Promise<BusinessPartnerPortalSapPullRecord[]>;

  markProcessed(record: BusinessPartnerPortalSapPullRecord): Promise<void>;

  /** Marks the row failed, counts the attempt and keeps the message of the failure. */
  markFailed(record: BusinessPartnerPortalSapPullRecord, errorMessage: string): Promise<void>;
}
