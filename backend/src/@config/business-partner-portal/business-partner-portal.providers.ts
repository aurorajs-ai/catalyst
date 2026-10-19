import { BusinessPartnerPortalAnthropicExtractionStepTwoService } from '@app/business-partner-portal/anthropic/index.js';
import { BusinessPartnerPortalAzureInvoiceOcrService } from '@app/business-partner-portal/azure/index.js';
import {
  BusinessPartnerPortalExtractionStepTwoService,
  BusinessPartnerPortalInvoiceOcrService,
} from '@app/business-partner-portal/shared/index.js';
import { Provider } from '@nestjs/common';

// Composition point: the ONLY file that binds the portal ports to a concrete provider. The
// choice is a project decision made here in code (no env read, no ternary); the BC core and
// `BusinessPartnerPortalModule` only spread the array.
// - OCR (step 1): Azure is the wired provider, so its adapter is constructed at boot and fails
//   closed when its credentials are missing.
// - Extraction step 2: Anthropic is the wired provider, so its adapter fails closed at boot without
//   `ANTHROPIC_API_KEY`. A project without step 2 binds `BusinessPartnerPortalExtractionStepTwoEmptyService`
//   (from `@app/business-partner-portal/shared/extraction-step-two/index.js`) instead and needs no key.
export const businessPartnerPortalProviderBindings: Provider[] = [
  {
    provide: BusinessPartnerPortalInvoiceOcrService,
    useClass: BusinessPartnerPortalAzureInvoiceOcrService,
  },
  {
    provide: BusinessPartnerPortalExtractionStepTwoService,
    useClass: BusinessPartnerPortalAnthropicExtractionStepTwoService,
  },
];
