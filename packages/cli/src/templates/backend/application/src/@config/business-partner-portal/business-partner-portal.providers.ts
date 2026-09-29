import { BusinessPartnerPortalAzureInvoiceOcrService } from '@app/business-partner-portal/azure/index.js';
import { BusinessPartnerPortalInvoiceOcrService } from '@app/business-partner-portal/shared/index.js';
import { Provider } from '@nestjs/common';

// Composition point: the ONLY file that binds the OCR port to a concrete provider. The
// choice is a project decision made here in code (no env read, no ternary); the BC core and
// `BusinessPartnerPortalModule` only spread the array. Azure is the wired provider, so its
// adapter is constructed at boot and fails closed when its credentials are missing.
export const businessPartnerPortalProviderBindings: Provider[] = [
  {
    provide: BusinessPartnerPortalInvoiceOcrService,
    useClass: BusinessPartnerPortalAzureInvoiceOcrService,
  },
];
