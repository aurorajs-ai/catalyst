/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - HttpModule import (required by SapPublicCloudAdapter and SapEventMeshConsumer)
 *   - SapQueueModule import (BullMQ queue registration for SAP_SYNC_QUEUE)
 *   - ScheduleModule import — no forRoot() here; forRoot() is already registered
 *     by OAuthModule and NorthwindModule in this app. Adding a second forRoot() throws.
 *   - SapPublicCloudAdapter, SapOnPremiseAdapter providers (both registered; both
 *     onModuleInit run; type-gate in each adapter keeps the non-selected one inert)
 *   - SAP_CONNECTION_PORT factory binding — selects the active adapter at boot via
 *     SAP_CONNECTION_TYPE env var (on-premise → SapOnPremiseAdapter, default
 *     public-cloud → SapPublicCloudAdapter)
 *   - SapClient provider
 *   - SapIngestHandler, SapEventMeshConsumer, SapEventMeshScheduler providers (ingestion flow — D11/HR-FLOWS-001)
 *   - SapSyncWorker, EventLogService, SyncStateService (projection + state — W6/HR-MODULES-001)
 *   - SapMonitoringQueryService (monitoring query/filter service — W7/HR-MODULES-001)
 *   - BusinessPartnerPollingSync (TEMPORARY — remove with the polling sync)
 */
import {
  SapIntegrationHandlers,
  SapIntegrationModels,
  SapIntegrationRepositories,
  SapIntegrationServices,
} from '@app/sap-integration';
import {
  BusinessPartnerPollingSync,
  SapEventMeshConsumer,
  SapEventMeshScheduler,
  SapIngestHandler,
} from '@app/sap-integration/application/consumers';
import {
  EventLogService,
  SapMonitoringQueryService,
  SapSyncErrorService,
  SyncStateService,
} from '@app/sap-integration/application/services';
import { SapSyncWorker } from '@app/sap-integration/application/workers';
import { SapOnPremiseAdapter, SapPublicCloudAdapter } from '@app/sap-integration/infrastructure';
import { SapClient } from '@app/sap-integration/infrastructure/services';
import { SharedModule } from '@aurora/shared.module';
import { SapQueueModule } from '@config/bullmq';
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SequelizeModule } from '@nestjs/sequelize';
import { sapConnectionPortProvider } from './sap-connection-port.provider';
import {
  SapIntegrationSapEventLogApiControllers,
  SapIntegrationSapEventLogApiResolvers,
} from './sap-event-log';
import { SapIntegrationSeeder } from './sap-integration.seeder';
import {
  SapIntegrationSapSyncErrorApiControllers,
  SapIntegrationSapSyncErrorApiResolvers,
} from './sap-sync-error';
import {
  SapIntegrationSapSyncStateApiControllers,
  SapIntegrationSapSyncStateApiResolvers,
} from './sap-sync-state';

@Module({
  imports: [
    SharedModule,
    SequelizeModule.forFeature([...SapIntegrationModels]),
    HttpModule,
    SapQueueModule,
    // ScheduleModule without forRoot() — forRoot() is already called by OAuthModule
    // and NorthwindModule. Calling it a second time throws a NestJS bootstrap error.
    // Importing ScheduleModule here (no forRoot) makes @Interval decorators in
    // this module's providers discoverable by the global scheduler.
    ScheduleModule,
  ],
  controllers: [
    ...SapIntegrationSapEventLogApiControllers,
    ...SapIntegrationSapSyncStateApiControllers,
    ...SapIntegrationSapSyncErrorApiControllers,
  ],
  providers: [
    SapIntegrationSeeder,
    ...SapIntegrationHandlers,
    ...SapIntegrationServices,
    ...SapIntegrationRepositories,
    ...SapIntegrationSapEventLogApiResolvers,
    ...SapIntegrationSapSyncStateApiResolvers,
    ...SapIntegrationSapSyncErrorApiResolvers,
    // Manually maintained — hand-written SAP connection adapters (D3 / Phase C).
    // Both adapters are registered so NestJS constructs them and runs their onModuleInit.
    // Each adapter's type-gate keeps the non-selected one inert during init.
    SapPublicCloudAdapter,
    SapOnPremiseAdapter,
    // Factory selects the active adapter by SAP_CONNECTION_TYPE at bootstrap.
    // Default (unset / 'public-cloud') preserves existing behaviour.
    sapConnectionPortProvider,
    SapClient,
    // Manually maintained — ingestion flow (D11 / HR-FLOWS-001 / HR-MODULES-001)
    SapIngestHandler,
    SapEventMeshConsumer,
    SapEventMeshScheduler,
    // Manually maintained — projection worker + state services (W6 / HR-MODULES-001)
    SapSyncWorker,
    EventLogService,
    SyncStateService,
    // Manually maintained — monitoring query service (W7 / HR-MODULES-001)
    SapMonitoringQueryService,
    // Manually maintained — sync error writer service (W2 / HR-MODULES-001)
    SapSyncErrorService,
    // TEMPORARY — remove with the polling sync (business-partner-polling.sync.ts)
    BusinessPartnerPollingSync,
  ],
})
export class SapIntegrationModule {}
