import {
  SapIntegrationSapEventLogHandlers,
  SapIntegrationSapEventLogModel,
  SapIntegrationSapEventLogServices,
  SapIntegrationSequelizeSapEventLogRepository,
} from './sap-event-log';
import {
  SapIntegrationSapSyncErrorHandlers,
  SapIntegrationSapSyncErrorModel,
  SapIntegrationSapSyncErrorServices,
  SapIntegrationSequelizeSapSyncErrorRepository,
} from './sap-sync-error';
import {
  SapIntegrationSapSyncStateHandlers,
  SapIntegrationSapSyncStateModel,
  SapIntegrationSapSyncStateServices,
  SapIntegrationSequelizeSapSyncStateRepository,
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
export const SapIntegrationModels = [
  SapIntegrationSapEventLogModel,
  SapIntegrationSapSyncStateModel,
  SapIntegrationSapSyncErrorModel,
];
export const SapIntegrationRepositories = [
  SapIntegrationSequelizeSapEventLogRepository,
  SapIntegrationSequelizeSapSyncStateRepository,
  SapIntegrationSequelizeSapSyncErrorRepository,
];
