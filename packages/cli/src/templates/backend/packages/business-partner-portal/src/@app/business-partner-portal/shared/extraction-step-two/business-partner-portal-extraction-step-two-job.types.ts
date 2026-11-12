import type { BusinessPartnerPortalExtractionStepTwoReadField } from './business-partner-portal-extraction-step-two-values.types.js';

/**
 * What the step 2 job carries: the invoice id and, once a batch is pending, its reference plus what
 * that batch asked (`askedFields`, `isReconciliationRequested`). They are the job's own progress,
 * kept with `job.updateData`; everything else is read from persisted data on every attempt. A job
 * submitted before the asked fields were stored carries neither.
 */
export interface BusinessPartnerPortalExtractionStepTwoJobPayload {
  invoiceId: string;
  ref?: string;
  askedFields?: BusinessPartnerPortalExtractionStepTwoReadField[];
  isReconciliationRequested?: boolean;
}
