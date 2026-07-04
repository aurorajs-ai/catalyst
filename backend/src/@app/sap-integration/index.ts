import {
  SapIntegrationDrizzleSapEventLogRepository,
  SapIntegrationSapEventLogHandlers,
  SapIntegrationSapEventLogServices,
} from './sap-event-log';
import {
  SapIntegrationDrizzleSapSyncErrorRepository,
  SapIntegrationSapSyncErrorHandlers,
  SapIntegrationSapSyncErrorServices,
} from './sap-sync-error';
import {
  SapIntegrationDrizzleSapSyncStateRepository,
  SapIntegrationSapSyncStateHandlers,
  SapIntegrationSapSyncStateServices,
} from './sap-sync-state';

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
