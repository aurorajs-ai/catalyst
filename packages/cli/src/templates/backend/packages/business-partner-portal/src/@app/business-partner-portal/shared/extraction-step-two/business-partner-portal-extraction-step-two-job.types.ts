/**
 * What the step 2 job carries: the invoice id and, once a batch is pending, its reference. The
 * reference is the job's own progress, kept with `job.updateData`; everything else is read from
 * persisted data on every attempt.
 */
export interface BusinessPartnerPortalExtractionStepTwoJobPayload {
  invoiceId: string;
  ref?: string;
}
