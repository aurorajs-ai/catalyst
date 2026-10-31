/**
 * QueueManagerModule — BC composition root for queue-manager.
 *
 * Design D1: persists `QueueLoadSnapshot`; everything else reads Redis live.
 * Design D2: owns BullModule.forRootAsync (global Redis connection).
 *   @nestjs/bullmq sets global:true on forRoot so SAP and other BCs consume the
 *   connection WITHOUT importing this module.
 * Design D4 (revised): queue-manager builds the inspectable queue registry at boot from the
 *   queues every bounded context declares with `QueueDeclarationModule.forFeature`, discovered
 *   through `DiscoveryService`. It keeps no list of queues of its own. The registry tokens and
 *   their consumers are co-located in the same module scope so NestJS can resolve them.
 *
 * HR-MODULES-001 COMPLY: real new BC module (not a shadow module).
 * HR-FLOWS-001 COMPLY: providers registered by barrel-and-spread.
 */
import {
  QUEUE_INSPECTOR_PORT,
  QUEUE_LOAD_READER_PORT,
} from '@app/queue-manager/domain/ports/index.js';
import {
  QueueManagerHandlers,
  QueueManagerRepositories,
  QueueManagerServices,
} from '@app/queue-manager/index.js';
import { BullBoardQueueInspectorAdapter } from '@app/queue-manager/infrastructure/index.js';
import { boundedContexts, permissions } from '@app/queue-manager/queue-manager.seed.js';
import { QUEUE_REGISTRY_PROVIDERS } from '@app/queue-manager/queue-registry.providers.js';
import {
  QueueManagerGetQueueLoadHistoryService,
  QueueManagerGetQueueLoadService,
  QueueManagerLoadSweepScheduler,
  QueueManagerLoadSweepService,
  QueueManagerLoadSweepWorker,
} from '@app/queue-manager/shared/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import {
  QUEUE_MANAGER_LOAD_SWEEP_COMPLETED_RETENTION,
  QUEUE_MANAGER_LOAD_SWEEP_FAILED_RETENTION,
  QUEUE_MANAGER_LOAD_SWEEP_QUEUE,
} from '@config/bullmq/index.js';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DiscoveryModule } from '@nestjs/core';
import { QueueManagerFlowsApiResolvers } from './flows/index.js';
import { QueueManagerQueueLoadSnapshotApiResolvers } from './queue-load-snapshot/index.js';

@Module({
  imports: [
    SharedModule,
    // Lets QUEUE_REGISTRY_PROVIDERS discover the queue declarations of the other bounded contexts.
    DiscoveryModule,
    // Design D2: this is the one and only BullModule.forRootAsync in the application.
    // @nestjs/bullmq marks forRoot global (bull.module.js:70,90), so sap-integration
    // and all other BCs can registerQueueAsync without importing QueueManagerModule.
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('REDIS_HOST', '127.0.0.1'),
          port: configService.get<number>('REDIS_PORT', 6379),
          ...(configService.get<string>('REDIS_PASSWORD')
            ? { password: configService.get<string>('REDIS_PASSWORD') }
            : {}),
          ...(configService.get<string>('REDIS_DB')
            ? { db: Number(configService.get<string>('REDIS_DB')) }
            : {}),
        },
      }),
    }),
    // The load sweep queue: the meter, deliberately not in the inspectable registry.
    BullModule.registerQueue({
      name: QUEUE_MANAGER_LOAD_SWEEP_QUEUE,
      defaultJobOptions: {
        removeOnComplete: QUEUE_MANAGER_LOAD_SWEEP_COMPLETED_RETENTION,
        removeOnFail: QUEUE_MANAGER_LOAD_SWEEP_FAILED_RETENTION,
      },
    }),
  ],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },

    // Queue registry (Design D4): built from the queues bounded contexts declare.
    // QUEUE_REGISTRY_PROVIDERS is declared in @app/queue-manager/queue-registry.providers so it
    // can be imported by the registry spec without pulling in this module's heavy chain.
    ...QUEUE_REGISTRY_PROVIDERS,

    // Redis connection token for the adapter
    {
      provide: 'QUEUE_MANAGER_REDIS_CONNECTION',
      useFactory: (configService: ConfigService) => ({
        host: configService.get<string>('REDIS_HOST', '127.0.0.1'),
        port: configService.get<number>('REDIS_PORT', 6379),
        ...(configService.get<string>('REDIS_PASSWORD')
          ? { password: configService.get<string>('REDIS_PASSWORD') }
          : {}),
        ...(configService.get<string>('REDIS_DB')
          ? { db: Number(configService.get<string>('REDIS_DB')) }
          : {}),
      }),
      inject: [ConfigService],
    },

    // Infrastructure adapter (zero-leak: registered here, not in BridgesModule)
    BullBoardQueueInspectorAdapter,

    // Port → adapter binding
    {
      provide: QUEUE_INSPECTOR_PORT,
      useExisting: BullBoardQueueInspectorAdapter,
    },
    {
      provide: QUEUE_LOAD_READER_PORT,
      useExisting: BullBoardQueueInspectorAdapter,
    },

    // Load sweep (every 5 min): scheduler enqueues, worker runs the service
    QueueManagerLoadSweepService,
    QueueManagerLoadSweepScheduler,
    QueueManagerLoadSweepWorker,

    // Load read model (current load and hourly history)
    QueueManagerGetQueueLoadService,
    QueueManagerGetQueueLoadHistoryService,

    // GraphQL resolvers (barrel-and-spread — HR-FLOWS-001)
    ...QueueManagerFlowsApiResolvers,
    ...QueueManagerHandlers,
    ...QueueManagerServices,
    ...QueueManagerRepositories,
    ...QueueManagerQueueLoadSnapshotApiResolvers,
  ],
})
export class QueueManagerModule {}
