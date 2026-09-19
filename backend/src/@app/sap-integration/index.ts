import {
  SapIntegrationDrizzleSapEventLogRepository,
  SapIntegrationSapEventLogHandlers,
  SapIntegrationSapEventLogServices,
} from './sap-event-log/index.js';
import {
  SapIntegrationDrizzleSapSyncErrorRepository,
  SapIntegrationSapSyncErrorHandlers,
  SapIntegrationSapSyncErrorServices,
} from './sap-sync-error/index.js';
import {
  SapIntegrationDrizzleSapSyncStateRepository,
  SapIntegrationSapSyncStateHandlers,
  SapIntegrationSapSyncStateServices,
} from './sap-sync-state/index.js';

/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration
 */
export const SapIntegrationHandlers = [
  ...SapIntegrationSapEventLogHandlers,
  ...SapIntegrationSapSyncStateHandlers,
  ...SapIntegrationSapSyncErrorHandlers,
];
export const SapIntegrationServices = [
  ...SapIntegrationSapEventLogServices,
  ...SapIntegrationSapSyncStateServices,
  ...SapIntegrationSapSyncErrorServices,
];
export const SapIntegrationRepositories = [
  SapIntegrationDrizzleSapEventLogRepository,
  SapIntegrationDrizzleSapSyncErrorRepository,
  SapIntegrationDrizzleSapSyncStateRepository,
];
