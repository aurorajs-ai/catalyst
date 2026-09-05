/**
 * BillingQueueModule — registers the six billing-run queues (design D11) against the global
 * BullMQ connection, one per pipeline stage (SYNC/CYCLE/CUSTOMER/INVOICE/PDF/REMITTANCE).
 *
 * Same shape as `SapQueueModule`: `BullModule.forRootAsync` was extracted to QueueManagerModule
 * (Design D2 there), and `@nestjs/bullmq` marks `forRoot` global, so `registerQueueAsync`
 * consumes the connection here without importing QueueManagerModule.
 *
 * Design D4 of queue-manager (single-source): the registry that makes these queues inspectable
 * in the panel is the hardcoded array in `@app/queue-manager/queue-registry.providers.ts` — queues
 * are NOT "contributed" cross-module; each queue name is declared once in that array too.
 */
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  BILLING_CUSTOMER_QUEUE,
  BILLING_CYCLE_QUEUE,
  BILLING_INVOICE_QUEUE,
  BILLING_PDF_QUEUE,
  BILLING_QUEUE_COMPLETED_RETENTION,
  BILLING_QUEUE_FAILED_RETENTION,
  BILLING_REMITTANCE_QUEUE,
  BILLING_SYNC_QUEUE,
} from './billing-queue.constants';

function registerBillingQueue(name: string, attemptsEnvKey: string, backoffEnvKey: string) {
  return BullModule.registerQueueAsync({
    name,
    imports: [ConfigModule],
    inject: [ConfigService],
    useFactory: (configService: ConfigService) => ({
      defaultJobOptions: {
        attempts: configService.get<number>(attemptsEnvKey, 5),
        backoff: {
          type: 'exponential' as const,
          delay: configService.get<number>(backoffEnvKey, 2000),
        },
        removeOnComplete: BILLING_QUEUE_COMPLETED_RETENTION,
        removeOnFail: BILLING_QUEUE_FAILED_RETENTION,
      },
    }),
  });
}

@Module({
  imports: [
    registerBillingQueue(BILLING_SYNC_QUEUE, 'BILLING_SYNC_MAX_ATTEMPTS', 'BILLING_SYNC_BACKOFF_MS'),
    registerBillingQueue(
      BILLING_CYCLE_QUEUE,
      'BILLING_CYCLE_MAX_ATTEMPTS',
      'BILLING_CYCLE_BACKOFF_MS',
    ),
    registerBillingQueue(
      BILLING_CUSTOMER_QUEUE,
      'BILLING_CUSTOMER_MAX_ATTEMPTS',
      'BILLING_CUSTOMER_BACKOFF_MS',
    ),
    registerBillingQueue(
      BILLING_INVOICE_QUEUE,
      'BILLING_INVOICE_MAX_ATTEMPTS',
      'BILLING_INVOICE_BACKOFF_MS',
    ),
    registerBillingQueue(BILLING_PDF_QUEUE, 'BILLING_PDF_MAX_ATTEMPTS', 'BILLING_PDF_BACKOFF_MS'),
    registerBillingQueue(
      BILLING_REMITTANCE_QUEUE,
      'BILLING_REMITTANCE_MAX_ATTEMPTS',
      'BILLING_REMITTANCE_BACKOFF_MS',
    ),
  ],
  exports: [BullModule],
})
export class BillingQueueModule {}
