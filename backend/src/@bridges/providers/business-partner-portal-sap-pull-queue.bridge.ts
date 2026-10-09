import { BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE } from '@bridges/business-partner-portal/sap-pull/index.js';
import { SapIntegrationPullQueueAdapter } from '@bridges/sap-integration/sap-pull-record/adapters/index.js';
import { Provider } from '@nestjs/common';

export const businessPartnerPortalSapPullQueueBridge: Provider = {
  provide: BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE,
  useExisting: SapIntegrationPullQueueAdapter,
};
