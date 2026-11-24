/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration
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
 *   - SapPullScheduler, SapPullWorker, SapPullExtractorService (delta pull flow — HR-FLOWS-001/HR-MODULES-001)
 */
import {
  SapEventMeshConsumer,
  SapEventMeshScheduler,
  SapIngestHandler,
  SapPullScheduler,
} from '@app/sap-integration/application/consumers/index.js';
import {
  EventLogService,
  SapMonitoringQueryService,
  SapPullExtractorService,
  SapSyncErrorService,
  SyncStateService,
} from '@app/sap-integration/application/services/index.js';
import { SapPullWorker, SapSyncWorker } from '@app/sap-integration/application/workers/index.js';
import {
  SapIntegrationHandlers,
  SapIntegrationRepositories,
  SapIntegrationServices,
} from '@app/sap-integration/index.js';
import {
  SapOnPremiseAdapter,
  SapPublicCloudAdapter,
} from '@app/sap-integration/infrastructure/index.js';
import { SapClient } from '@app/sap-integration/infrastructure/services/index.js';
import { boundedContexts, permissions } from '@app/sap-integration/sap-integration.seed.js';
import {
  SapIntegrationGetSapPullRecordsService,
  SapIntegrationUpdateSapPullRecordByIdService,
  SapIntegrationUpdateSapPullRecordsService,
} from '@app/sap-integration/sap-pull-record/index.js';
import { SapIntegrationFindSapPullSourceService } from '@app/sap-integration/sap-pull-source/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { SapQueueModule } from '@config/bullmq/index.js';
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { sapConnectionPortProvider } from './sap-connection-port.provider.js';
import {
  SapIntegrationSapEventLogApiControllers,
  SapIntegrationSapEventLogApiResolvers,
} from './sap-event-log/index.js';
import {
  SapIntegrationSapPullRecordApiControllers,
  SapIntegrationSapPullRecordApiResolvers,
} from './sap-pull-record/index.js';
import {
  SapIntegrationSapPullSourceApiControllers,
  SapIntegrationSapPullSourceApiResolvers,
} from './sap-pull-source/index.js';
import {
  SapIntegrationSapSyncErrorApiControllers,
  SapIntegrationSapSyncErrorApiResolvers,
} from './sap-sync-error/index.js';
import {
  SapIntegrationSapSyncStateApiControllers,
  SapIntegrationSapSyncStateApiResolvers,
} from './sap-sync-state/index.js';

@Module({
  imports: [
    SharedModule,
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
    ...SapIntegrationSapPullSourceApiControllers,
    ...SapIntegrationSapPullRecordApiControllers,
  ],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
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
    // Manually maintained — delta pull flow (HR-FLOWS-001 / HR-MODULES-001)
    SapPullScheduler,
    SapPullWorker,
    SapPullExtractorService,
    ...SapIntegrationSapPullSourceApiResolvers,
    ...SapIntegrationSapPullRecordApiResolvers,
  ],
  // Manually maintained — only the services the portal's SapIntegrationPullQueueAdapter injects
  // (HR-BRIDGES-003, E3).
  exports: [
    SapIntegrationGetSapPullRecordsService,
    SapIntegrationUpdateSapPullRecordByIdService,
    SapIntegrationUpdateSapPullRecordsService,
    SapIntegrationFindSapPullSourceService,
  ],
})
export class SapIntegrationModule {}
