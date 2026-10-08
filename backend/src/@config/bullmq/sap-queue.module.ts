/**
 * SapQueueModule — registers SAP_SYNC_QUEUE and SAP_PULL_QUEUE against the global BullMQ connection.
 *
 * BullModule.forRootAsync was extracted to QueueManagerModule (Design D2).
 * @nestjs/bullmq marks forRoot global, so this module's registerQueueAsync
 * consumes the connection without importing QueueManagerModule.
 *
 * Design D4 (single-source): queue-manager owns a hardcoded single-source registry
 * (SAP_SYNC_QUEUE, SAP_PULL_QUEUE, ...) via QUEUE_REGISTRY_PROVIDERS in @app/queue-manager/.
 * Queues are NOT "contributed" cross-module; each queue name is declared once in that array.
 */
import { BullModule, RegisterQueueOptions } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  SAP_PULL_COMPLETED_RETENTION,
  SAP_PULL_FAILED_RETENTION,
  SAP_PULL_QUEUE,
  SAP_SYNC_COMPLETED_RETENTION,
  SAP_SYNC_FAILED_RETENTION,
  SAP_SYNC_QUEUE,
} from './sap-queue.constants.js';

export function sapPullQueueOptions(configService: ConfigService): RegisterQueueOptions {
  return {
    defaultJobOptions: {
      attempts: configService.get<number>('SAP_PULL_MAX_ATTEMPTS', 3),
      backoff: {
        type: 'exponential',
        delay: configService.get<number>('SAP_PULL_BACKOFF_MS', 60000),
      },
      removeOnComplete: SAP_PULL_COMPLETED_RETENTION,
      removeOnFail: SAP_PULL_FAILED_RETENTION,
    },
  };
}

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
    BullModule.registerQueueAsync({
      name: SAP_PULL_QUEUE,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: sapPullQueueOptions,
    }),
  ],
  exports: [BullModule],
})
export class SapQueueModule {}
