import { BusinessPartnerProjectorAdapter } from '@bridges/partner/partner-replica/adapters/index.js';
import { SAP_EVENT_PROJECTOR_TOKEN } from '@bridges/sap-integration/sap-event/index.js';
import { ExistingProvider } from '@nestjs/common';

/**
 * Binds SAP_EVENT_PROJECTOR_TOKEN to the BusinessPartnerProjectorAdapter.
 *
 * DISPATCH vs. REGISTRATION:
 *   The registry (KeyedHandlerRegistry via @Handler + DiscoveryService) is the
 *   RUNTIME dispatch path — SapSyncWorker calls registry.resolveAll(event.type)
 *   for fan-out, not NestJS token injection.
 *
 *   This bridge registration marks the HR-BRIDGES-002 cross-BC seam and makes
 *   the adapter a named provider under SAP_EVENT_PROJECTOR_TOKEN in the DI
 *   container. It is available for direct injection when a single-projector
 *   lookup is needed (e.g. admin tooling) and keeps the cross-BC contract
 *   explicit and auditable.
 *
 * Zero-leak variant: adapter is registered (and exported) by PartnerModule;
 * this bridge only creates the token alias — no provider duplication.
 */
export const businessPartnerProjectorBridge: ExistingProvider = {
  provide: SAP_EVENT_PROJECTOR_TOKEN,
  useExisting: BusinessPartnerProjectorAdapter,
};
