import { SapIntegrationPullQueueAdapter } from '@bridges/business-partner-portal/sap-pull/adapters/index.js';
import { BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE } from '@bridges/business-partner-portal/sap-pull/index.js';
import { Provider } from '@nestjs/common';

export const businessPartnerPortalSapPullQueueBridge: Provider = {
  provide: BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE,
  useExisting: SapIntegrationPullQueueAdapter,
};
