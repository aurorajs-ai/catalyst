import { BUSINESS_PARTNER_PORTAL_COUNTRY_READER } from '@bridges/business-partner-portal/country/index.js';
import { CommonGeographyReaderAdapter } from '@bridges/common/geography/adapters/index.js';
import { Provider } from '@nestjs/common';

export const businessPartnerPortalCountryReaderBridge: Provider = {
  provide: BUSINESS_PARTNER_PORTAL_COUNTRY_READER,
  useExisting: CommonGeographyReaderAdapter,
};
