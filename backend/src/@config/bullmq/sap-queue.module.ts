/**
 * SapQueueModule — registers SAP_SYNC_QUEUE against the global BullMQ connection.
 *
 * BullModule.forRootAsync was extracted to QueueManagerModule (Design D2).
 * @nestjs/bullmq marks forRoot global, so this module's registerQueueAsync
 * consumes the connection without importing QueueManagerModule.
 * SAP_SYNC_QUEUE is also contributed to the queue-manager registry in
 * QueueManagerModule (QUEUE_NAMES_TOKEN — Design D4).
 */
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SAP_SYNC_QUEUE } from './sap-queue.constants';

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
          removeOnComplete: true,
          removeOnFail: false,
        },
      }),
    }),
  ],
  exports: [BullModule],
})
export class SapQueueModule {}
