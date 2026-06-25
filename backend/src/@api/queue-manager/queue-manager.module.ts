/**
 * QueueManagerModule — BC composition root for queue-manager.
 *
 * Design D1: no persistence, stateless BC — reads Redis live, issues commands.
 * Design D2: owns BullModule.forRootAsync (global Redis connection).
 *   @nestjs/bullmq sets global:true on forRoot so SAP and other BCs consume the
 *   connection WITHOUT importing this module.
 * Design D4: each BC contributes its queue name via QUEUE_NAMES_TOKEN; this module
 *   aggregates them into QUEUE_REGISTRY_AGGREGATOR_TOKEN for the adapter.
 *
 * HR-MODULES-001 COMPLY: real new BC module (not a shadow module).
 * HR-FLOWS-001 COMPLY: providers registered by barrel-and-spread.
 */
import {
  QUEUE_INSPECTOR_PORT,
  QUEUE_NAMES_TOKEN,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
} from '@app/queue-manager/domain/ports';
import { BullBoardQueueInspectorAdapter } from '@app/queue-manager/infrastructure';
import { SharedModule } from '@aurora/shared.module';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { QueueManagerFlowsApiResolvers } from './flows';
import { QueueManagerSeeder } from './queue-manager.seeder';

@Module({
  imports: [
    SharedModule,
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
        },
      }),
    }),
  ],
  providers: [
    // Seeder — seeds the four tiered permissions at bootstrap
    QueueManagerSeeder,

    // Queue registry: the QUEUE_NAMES_TOKEN is contributed by each BC;
    // the aggregator factory flattens all contributions into a string[].
    // sap-integration contributes SAP_SYNC_QUEUE below.
    {
      provide: QUEUE_NAMES_TOKEN,
      useValue: 'sap-sync', // SAP_SYNC_QUEUE contributed here (Design D4)
    },
    {
      provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
      useFactory: (names: string) => [...new Set([names].flat())],
      inject: [QUEUE_NAMES_TOKEN],
    },

    // Redis connection token for the adapter
    {
      provide: 'QUEUE_MANAGER_REDIS_CONNECTION',
      useFactory: (configService: ConfigService) => ({
        host: configService.get<string>('REDIS_HOST', '127.0.0.1'),
        port: configService.get<number>('REDIS_PORT', 6379),
        ...(configService.get<string>('REDIS_PASSWORD')
          ? { password: configService.get<string>('REDIS_PASSWORD') }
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

    // GraphQL resolvers (barrel-and-spread — HR-FLOWS-001)
    ...QueueManagerFlowsApiResolvers,
  ],
})
export class QueueManagerModule {}
