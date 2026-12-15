import { type WithRequestContextEnvelope } from '@aurorajs.dev/core-back';
import type { BusinessPartnerPortalExtractionStepTwoAskedField } from './business-partner-portal-extraction-step-two-values.types.js';

/**
 * What the step 2 job carries: the invoice id and, once a batch is pending, its reference together
 * with the requests that batch was submitted with. `ref` and `asked` travel together, so a payload
 * with one and not the other does not type-check. Both are the job's own progress, kept with
 * `job.updateData`; everything else is read from persisted data on every attempt. `asked` travels
 * with the ref because the context is rebuilt when the batch is collected, and by then the profile
 * may have changed: what the run records as read must be what it asked, not what the profile says now.
 * `job.updateData` replaces the whole data, so every call re-sends the request context envelope.
 */
export type BusinessPartnerPortalExtractionStepTwoJobPayload =
  | { invoiceId: string; ref?: undefined; asked?: undefined }
  | {
      invoiceId: string;
      ref: string;
      asked: BusinessPartnerPortalExtractionStepTwoAskedField[];
    };

/** The payload as the worker reads it back: with the request context envelope the producer wrote. */
export type BusinessPartnerPortalExtractionStepTwoJobData =
  WithRequestContextEnvelope<BusinessPartnerPortalExtractionStepTwoJobPayload>;
