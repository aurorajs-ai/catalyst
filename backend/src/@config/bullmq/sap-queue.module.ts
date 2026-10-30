/**
 * SapQueueModule — registers SAP_SYNC_QUEUE and SAP_PULL_QUEUE against the global BullMQ connection.
 *
 * BullModule.forRootAsync was extracted to QueueManagerModule (Design D2).
 * @nestjs/bullmq marks forRoot global, so this module's registerQueueAsync
 * consumes the connection without importing QueueManagerModule.
 *
 * The two queues are also declared here with QueueDeclarationModule.forFeature, from the same
 * constants, so queue-manager (when installed) discovers them for the panel and the load sweep
 * without listing them itself.
 */
import {
  QueueDeclarationModule,
  type QueueDeclaration,
} from '@aurora/modules/queue-declaration/index.js';
import { BullModule, RegisterQueueOptions } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  SAP_PULL_COMPLETED_RETENTION,
  SAP_PULL_CONCURRENCY,
  SAP_PULL_FAILED_RETENTION,
  SAP_PULL_QUEUE,
  SAP_SYNC_COMPLETED_RETENTION,
  SAP_SYNC_CONCURRENCY,
  SAP_SYNC_FAILED_RETENTION,
  SAP_SYNC_QUEUE,
} from './sap-queue.constants.js';

export const sapQueueDeclarations: QueueDeclaration[] = [
  {
    name: SAP_SYNC_QUEUE,
    concurrency: SAP_SYNC_CONCURRENCY,
    retention: { completed: SAP_SYNC_COMPLETED_RETENTION, failed: SAP_SYNC_FAILED_RETENTION },
  },
  {
    name: SAP_PULL_QUEUE,
    concurrency: SAP_PULL_CONCURRENCY,
    retention: { completed: SAP_PULL_COMPLETED_RETENTION, failed: SAP_PULL_FAILED_RETENTION },
  },
];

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
    QueueDeclarationModule.forFeature(sapQueueDeclarations),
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
