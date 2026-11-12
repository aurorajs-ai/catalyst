import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalExtractionStepTwoService } from './business-partner-portal-extraction-step-two.service.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS,
  type BusinessPartnerPortalExtractionStepTwoResult,
} from './business-partner-portal-extraction-step-two.types.js';

/**
 * The adapter of a project without step 2: it answers nothing, so every step 1 value stays. It
 * takes the same job path as a real adapter, which gives the same states and traces (every field
 * `NOT_FOUND`), makes no reconciliation and needs no API key.
 */
@Injectable()
export class BusinessPartnerPortalExtractionStepTwoEmptyService extends BusinessPartnerPortalExtractionStepTwoService {
  async submit(): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    return this.emptyAnswer();
  }

  // Nothing is ever pending here; the answer is the same so a stray collect cannot stall a job.
  async collect(): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    return this.emptyAnswer();
  }

  private emptyAnswer(): BusinessPartnerPortalExtractionStepTwoResult {
    return {
      status: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.COMPLETED,
      answer: { header: [], lines: [], reconciliation: null },
      // No model reads anything here: the trace of a run says so instead of naming one.
      reader: { model: 'none', promptVersion: 'none' },
    };
  }
}
