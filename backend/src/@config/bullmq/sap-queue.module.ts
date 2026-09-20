/**
 * SapQueueModule — registers SAP_SYNC_QUEUE against the global BullMQ connection.
 *
 * BullModule.forRootAsync was extracted to QueueManagerModule (Design D2).
 * @nestjs/bullmq marks forRoot global, so this module's registerQueueAsync
 * consumes the connection without importing QueueManagerModule.
 *
 * Design D4 (single-source): queue-manager owns a hardcoded single-source registry
 * [SAP_SYNC_QUEUE] via QUEUE_REGISTRY_PROVIDERS in @app/queue-manager/. Queues are
 * NOT "contributed" cross-module; each queue name is declared once in that array.
 */
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  SAP_SYNC_COMPLETED_RETENTION,
  SAP_SYNC_FAILED_RETENTION,
  SAP_SYNC_QUEUE,
} from './sap-queue.constants.js';

@Module({
  imports: [
    BullModule.registerQueueAsync({
      name: SAP_SYNC_QUEUE,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        defaultJobOptions: {
          attempts: configService.get<number>('SAP_SYNC_MAX_ATTEMPTS', 5),
          backoff: {
            type: 'exponential',
            delay: configService.get<number>('SAP_SYNC_BACKOFF_MS', 2000),
          },
          removeOnComplete: SAP_SYNC_COMPLETED_RETENTION,
          removeOnFail: SAP_SYNC_FAILED_RETENTION,
        },
      }),
    }),
  ],
  exports: [BullModule],
})
export class SapQueueModule {}
