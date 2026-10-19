import type {
  BusinessPartnerPortalExtractionStepTwoRequest,
  BusinessPartnerPortalExtractionStepTwoResult,
} from './business-partner-portal-extraction-step-two.types.js';

// Abstract class doubling as the DI token; the concrete adapter is bound in
// `@config/business-partner-portal`. A failure is an exception: the job retries it, and an
// unrecoverable one (a refusal, a missing model) makes the job stop retrying.
export abstract class BusinessPartnerPortalExtractionStepTwoService {
  abstract submit(
    request: BusinessPartnerPortalExtractionStepTwoRequest,
  ): Promise<BusinessPartnerPortalExtractionStepTwoResult>;

  /** Collects a result a previous `submit` left pending, by the reference it returned. */
  abstract collect(ref: string): Promise<BusinessPartnerPortalExtractionStepTwoResult>;
}
