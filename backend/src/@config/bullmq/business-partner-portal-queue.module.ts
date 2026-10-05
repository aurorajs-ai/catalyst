/**
 * BusinessPartnerPortalQueueModule — registers BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE
 * against the global BullMQ connection, the same way SapQueueModule does for SAP.
 *
 * The queue name and its retention are also declared in
 * @app/queue-manager/queue-registry.providers so Bull Board lists the queue.
 */
import { BullModule, RegisterQueueOptions } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
} from './business-partner-portal-queue.constants.js';

export function businessPartnerPortalDocumentExtractionQueueOptions(
  configService: ConfigService,
): RegisterQueueOptions {
  return {
    defaultJobOptions: {
      attempts: configService.get<number>('BPP_DOCUMENT_EXTRACTION_MAX_ATTEMPTS', 5),
      backoff: {
        type: 'exponential',
        delay: configService.get<number>('BPP_DOCUMENT_EXTRACTION_BACKOFF_MS', 2000),
      },
      removeOnComplete: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_COMPLETED_RETENTION,
      removeOnFail: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_FAILED_RETENTION,
    },
  };
}

@Module({
  imports: [
    BullModule.registerQueueAsync({
      name: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: businessPartnerPortalDocumentExtractionQueueOptions,
    }),
  ],
  exports: [BullModule],
})
export class BusinessPartnerPortalQueueModule {}
