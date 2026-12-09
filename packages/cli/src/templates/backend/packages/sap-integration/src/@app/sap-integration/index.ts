import {
  SapIntegrationDrizzleSapEventLogRepository,
  SapIntegrationSapEventLogHandlers,
  SapIntegrationSapEventLogServices,
} from './sap-event-log/index.js';
import {
  SapIntegrationDrizzleSapPullRecordRepository,
  SapIntegrationSapPullRecordHandlers,
  SapIntegrationSapPullRecordServices,
} from './sap-pull-record/index.js';
import {
  SapIntegrationDrizzleSapPullSourceRepository,
  SapIntegrationSapPullSourceHandlers,
  SapIntegrationSapPullSourceServices,
} from './sap-pull-source/index.js';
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
 * @source blueprint/sap-integration
 */
export const SapIntegrationHandlers = [
  ...SapIntegrationSapEventLogHandlers,
  ...SapIntegrationSapSyncStateHandlers,
  ...SapIntegrationSapSyncErrorHandlers,
  ...SapIntegrationSapPullSourceHandlers,
  ...SapIntegrationSapPullRecordHandlers,
];
export const SapIntegrationServices = [
  ...SapIntegrationSapEventLogServices,
  ...SapIntegrationSapSyncStateServices,
  ...SapIntegrationSapSyncErrorServices,
  ...SapIntegrationSapPullSourceServices,
  ...SapIntegrationSapPullRecordServices,
];
export const SapIntegrationRepositories = [
  SapIntegrationDrizzleSapEventLogRepository,
  SapIntegrationDrizzleSapSyncErrorRepository,
  SapIntegrationDrizzleSapSyncStateRepository,
  SapIntegrationDrizzleSapPullSourceRepository,
  SapIntegrationDrizzleSapPullRecordRepository,
];
