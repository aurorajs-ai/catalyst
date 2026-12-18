/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing
 */
import { boundedContexts, permissions } from '@app/auditing/auditing.seed.js';
import { AuditingDataChangeRetentionService } from '@app/auditing/data-change/shared/services/auditing-data-change-retention.service.js';
import {
  AuditingHttpCommunicationRecorder,
  AuditingHttpCommunicationRetentionService,
} from '@app/auditing/http-communication/index.js';
import { AuditingHandlers, AuditingRepositories, AuditingServices } from '@app/auditing/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { AuditingDataChangeWriterAdapter } from '@bridges/auditing/data-change/adapters/index.js';
import { AuditingHttpMonitorAdapter } from '@bridges/auditing/http-communication/adapters/index.js';
import { Module } from '@nestjs/common';
import { AuditingSeeder } from './auditing.seeder.js';
import {
  AuditingDataChangeApiControllers,
  AuditingDataChangeApiResolvers,
} from './data-change/index.js';
import {
  AuditingHttpCommunicationApiControllers,
  AuditingHttpCommunicationApiResolvers,
} from './http-communication/index.js';

@Module({
  imports: [SharedModule],
  controllers: [...AuditingDataChangeApiControllers, ...AuditingHttpCommunicationApiControllers],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    ...AuditingHandlers,
    ...AuditingServices,
    ...AuditingRepositories,
    ...AuditingDataChangeApiResolvers,
    // manually maintained, re-apply after regen: zero-leak writer adapter bound to AuditingWriter
    // by the bridge in project.composition.ts (design D6)
    AuditingDataChangeWriterAdapter,
    // manually maintained, re-apply after regen: seeds the auditing.retentionDays key-value
    AuditingSeeder,
    // manually maintained, re-apply after regen: daily purge of expired records (design D9)
    AuditingDataChangeRetentionService,
    ...AuditingHttpCommunicationApiResolvers,
    // manually maintained, re-apply after regen: the buffered writer and the monitor adapter bound to
    // AUDITING_HTTP_MONITOR by the bridge in @bridges/providers
    AuditingHttpCommunicationRecorder,
    AuditingHttpMonitorAdapter,
    // manually maintained, re-apply after regen: daily purge of expired communication records
    AuditingHttpCommunicationRetentionService,
  ],
  exports: [AuditingDataChangeWriterAdapter, AuditingHttpMonitorAdapter],
})
export class AuditingModule {}
