/**
 * BusinessPartnerPortalQueueModule — registers BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE and
 * BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE and
 * BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE and
 * BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE and
 * BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE and
 * BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE and
 * BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE against the global BullMQ connection, the same
 * way SapQueueModule does for SAP.
 *
 * The seven queues are also declared here with QueueDeclarationModule.forFeature, from the same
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
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE,
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_FAILED_RETENTION,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
} from './business-partner-portal-queue.constants.js';

/**
 * Queues this bounded context declares for queue-manager. The document extraction queue carries
 * the retention of @rule BR-BPP-SUPPLIER-DOCUMENT-028.
 */
export const businessPartnerPortalQueueDeclarations: QueueDeclaration[] = [
  {
    name: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
    concurrency: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_CONCURRENCY,
    retention: {
      completed: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_COMPLETED_RETENTION,
      failed: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_FAILED_RETENTION,
    },
  },
  {
    name: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE,
    concurrency: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_CONCURRENCY,
    retention: {
      completed: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_COMPLETED_RETENTION,
      failed: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_FAILED_RETENTION,
    },
  },
  {
    name: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE,
    concurrency: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_CONCURRENCY,
    retention: {
      completed: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_COMPLETED_RETENTION,
      failed: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_FAILED_RETENTION,
    },
  },
  {
    name: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
    concurrency: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONCURRENCY,
    retention: {
      completed: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_COMPLETED_RETENTION,
      failed: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FAILED_RETENTION,
    },
  },
  {
    name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE,
    concurrency: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_CONCURRENCY,
    retention: {
      completed: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_COMPLETED_RETENTION,
      failed: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_FAILED_RETENTION,
    },
  },
  {
    name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
    concurrency: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_CONCURRENCY,
    retention: {
      completed: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_COMPLETED_RETENTION,
      failed: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_FAILED_RETENTION,
    },
  },
  {
    name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE,
    concurrency: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_CONCURRENCY,
    retention: {
      completed: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_COMPLETED_RETENTION,
      failed: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_FAILED_RETENTION,
    },
  },
];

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

export function businessPartnerPortalMailboxIngestionQueueOptions(): RegisterQueueOptions {
  return {
    name: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE,
    defaultJobOptions: {
      // The next scheduled tick is the retry of a failed job, so BullMQ does not add its own.
      attempts: 1,
      removeOnComplete: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_COMPLETED_RETENTION,
      removeOnFail: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_FAILED_RETENTION,
    },
  };
}

export function businessPartnerPortalInvoiceHoldReleaseQueueOptions(
  configService: ConfigService,
): RegisterQueueOptions {
  return {
    name: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE,
    defaultJobOptions: {
      // A release that fails (database down) is retried with backoff; the guard in the releaser
      // makes a retry after a partial success harmless.
      attempts: configService.get<number>('BPP_INVOICE_HOLD_RELEASE_MAX_ATTEMPTS', 5),
      backoff: {
        type: 'exponential',
        delay: configService.get<number>('BPP_INVOICE_HOLD_RELEASE_BACKOFF_MS', 2000),
      },
      removeOnComplete: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_COMPLETED_RETENTION,
      removeOnFail: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_FAILED_RETENTION,
    },
  };
}

export function businessPartnerPortalExtractionStepTwoQueueOptions(
  configService: ConfigService,
): RegisterQueueOptions {
  return {
    name: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
    defaultJobOptions: {
      // A model failure is retried with growing waits; only the exhausted attempts send the invoice
      // to review. A batch that is still processing defers the job without using an attempt.
      attempts: configService.get<number>('BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS', 5),
      backoff: {
        type: 'exponential',
        delay: configService.get<number>('BPP_EXTRACTION_STEP_TWO_BACKOFF_MS', 2000),
      },
      removeOnComplete: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_COMPLETED_RETENTION,
      removeOnFail: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FAILED_RETENTION,
    },
  };
}

export function businessPartnerPortalPurchaseInvoiceProcessingQueueOptions(): RegisterQueueOptions {
  return {
    name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE,
    defaultJobOptions: {
      // The claim moves the invoice out of EXTRACTED, so a retry would end without work: an invoice
      // stuck in PROCESSING is the timeout sweep's, which makes it visible in ERROR.
      attempts: 1,
      removeOnComplete: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_COMPLETED_RETENTION,
      removeOnFail: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_FAILED_RETENTION,
    },
  };
}

export function businessPartnerPortalPurchaseInvoiceSendQueueOptions(
  configService: ConfigService,
): RegisterQueueOptions {
  return {
    name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
    defaultJobOptions: {
      // Only a transport failure is retried (the job fails at once on a rejection); the exhausted
      // attempts send the invoice to ERROR with SEND_ERP_ERROR.
      attempts: configService.get<number>('BPP_PURCHASE_INVOICE_SEND_MAX_ATTEMPTS', 5),
      backoff: {
        type: 'exponential',
        delay: configService.get<number>('BPP_PURCHASE_INVOICE_SEND_BACKOFF_MS', 2000),
      },
      removeOnComplete: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_COMPLETED_RETENTION,
      removeOnFail: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_FAILED_RETENTION,
    },
  };
}

export function businessPartnerPortalPurchaseInvoiceArchiveQueueOptions(
  configService: ConfigService,
): RegisterQueueOptions {
  return {
    name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE,
    defaultJobOptions: {
      // A connection or upload failure is retried with growing waits (60 s, 2 min, 4 min, ...: the
      // archive server of a legal entity is often down for minutes, not seconds); a configuration
      // failure fails the job at once. The exhausted attempts leave the invoice in the sent state with
      // a trace, and a successful connection test of the legal entity enqueues it again.
      attempts: configService.get<number>('BPP_PURCHASE_INVOICE_ARCHIVE_MAX_ATTEMPTS', 5),
      backoff: {
        type: 'exponential',
        delay: configService.get<number>('BPP_PURCHASE_INVOICE_ARCHIVE_BACKOFF_MS', 60_000),
      },
      removeOnComplete: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_COMPLETED_RETENTION,
      removeOnFail: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_FAILED_RETENTION,
    },
  };
}

@Module({
  imports: [
    QueueDeclarationModule.forFeature(businessPartnerPortalQueueDeclarations),
    BullModule.registerQueueAsync({
      name: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: businessPartnerPortalDocumentExtractionQueueOptions,
    }),
    BullModule.registerQueue(businessPartnerPortalMailboxIngestionQueueOptions()),
    BullModule.registerQueueAsync({
      name: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: businessPartnerPortalInvoiceHoldReleaseQueueOptions,
    }),
    BullModule.registerQueueAsync({
      name: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: businessPartnerPortalExtractionStepTwoQueueOptions,
    }),
    BullModule.registerQueue(businessPartnerPortalPurchaseInvoiceProcessingQueueOptions()),
    BullModule.registerQueueAsync({
      name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: businessPartnerPortalPurchaseInvoiceSendQueueOptions,
    }),
    BullModule.registerQueueAsync({
      name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: businessPartnerPortalPurchaseInvoiceArchiveQueueOptions,
    }),
  ],
  exports: [BullModule],
})
export class BusinessPartnerPortalQueueModule {}
