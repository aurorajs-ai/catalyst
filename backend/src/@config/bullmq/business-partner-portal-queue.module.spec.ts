// The portal workers are imported by file because none of the portal barrels exports them.
import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-release.worker.js';
import { BusinessPartnerPortalExtractionStepTwoWorker } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.js';
import { BusinessPartnerPortalMailboxIngestionWorker } from '@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveWorker } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingWorker } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceSendWorker } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.js';
import { BusinessPartnerPortalSupplierDocumentExtractionWorker } from '@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.js';
import { ConfigService } from '@nestjs/config';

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
import {
  businessPartnerPortalDocumentExtractionQueueOptions,
  businessPartnerPortalExtractionStepTwoQueueOptions,
  businessPartnerPortalInvoiceHoldReleaseQueueOptions,
  businessPartnerPortalMailboxIngestionQueueOptions,
  businessPartnerPortalPurchaseInvoiceArchiveQueueOptions,
  businessPartnerPortalPurchaseInvoiceProcessingQueueOptions,
  businessPartnerPortalPurchaseInvoiceSendQueueOptions,
  businessPartnerPortalQueueDeclarations,
} from './business-partner-portal-queue.module.js';

const configWith = (env: Record<string, number>): ConfigService =>
  ({
    get: (key: string, fallback?: number) => env[key] ?? fallback,
  }) as unknown as ConfigService;

describe('businessPartnerPortalDocumentExtractionQueueOptions', () => {
  it('reads attempts and the exponential backoff delay from the environment', () => {
    const { defaultJobOptions } = businessPartnerPortalDocumentExtractionQueueOptions(
      configWith({
        BPP_DOCUMENT_EXTRACTION_MAX_ATTEMPTS: 7,
        BPP_DOCUMENT_EXTRACTION_BACKOFF_MS: 1234,
      }),
    );

    expect(defaultJobOptions?.attempts).toBe(7);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 1234 });
  });

  it('falls back to 5 attempts and a 2000 ms delay when the variables are absent', () => {
    const { defaultJobOptions } = businessPartnerPortalDocumentExtractionQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.attempts).toBe(5);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 2000 });
  });

  it('applies the retention declared for the queue registry', () => {
    const { defaultJobOptions } = businessPartnerPortalDocumentExtractionQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.removeOnComplete).toEqual(
      BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_COMPLETED_RETENTION,
    );
    expect(defaultJobOptions?.removeOnFail).toEqual(
      BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_FAILED_RETENTION,
    );
  });
});

describe('businessPartnerPortalMailboxIngestionQueueOptions', () => {
  it('registers the mailbox ingestion queue under its own name', () => {
    expect(businessPartnerPortalMailboxIngestionQueueOptions().name).toBe(
      BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE,
    );
    expect(BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE).toBe(
      'business-partner-portal-mailbox-ingestion',
    );
  });

  it('applies the retention declared for the queue registry and never retries within a tick', () => {
    const { defaultJobOptions } = businessPartnerPortalMailboxIngestionQueueOptions();

    expect(defaultJobOptions?.removeOnComplete).toEqual(
      BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_COMPLETED_RETENTION,
    );
    expect(defaultJobOptions?.removeOnFail).toEqual(
      BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_FAILED_RETENTION,
    );
    // The next scheduled tick is the retry: a failed job is not retried by BullMQ on top of it.
    expect(defaultJobOptions?.attempts).toBe(1);
  });
});

describe('businessPartnerPortalInvoiceHoldReleaseQueueOptions', () => {
  it('registers the hold release queue under its own name', () => {
    expect(businessPartnerPortalInvoiceHoldReleaseQueueOptions(configWith({})).name).toBe(
      BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE,
    );
    expect(BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE).toBe(
      'business-partner-portal-invoice-hold-release',
    );
  });

  it('reads attempts and the exponential backoff delay from the environment, with defaults', () => {
    const configured = businessPartnerPortalInvoiceHoldReleaseQueueOptions(
      configWith({
        BPP_INVOICE_HOLD_RELEASE_MAX_ATTEMPTS: 7,
        BPP_INVOICE_HOLD_RELEASE_BACKOFF_MS: 1234,
      }),
    ).defaultJobOptions;
    const defaults = businessPartnerPortalInvoiceHoldReleaseQueueOptions(
      configWith({}),
    ).defaultJobOptions;

    expect(configured?.attempts).toBe(7);
    expect(configured?.backoff).toEqual({ type: 'exponential', delay: 1234 });
    expect(defaults?.attempts).toBe(5);
    expect(defaults?.backoff).toEqual({ type: 'exponential', delay: 2000 });
  });

  it('applies the retention declared for the queue registry', () => {
    const { defaultJobOptions } = businessPartnerPortalInvoiceHoldReleaseQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.removeOnComplete).toEqual(
      BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_COMPLETED_RETENTION,
    );
    expect(defaultJobOptions?.removeOnFail).toEqual(
      BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_FAILED_RETENTION,
    );
  });
});

describe('businessPartnerPortalExtractionStepTwoQueueOptions', () => {
  it('registers the step 2 queue under its own name', () => {
    expect(businessPartnerPortalExtractionStepTwoQueueOptions(configWith({})).name).toBe(
      BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
    );
    expect(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE).toBe(
      'business-partner-portal-extraction-step-two',
    );
  });

  it('reads attempts and the exponential backoff delay from its own variables', () => {
    const { defaultJobOptions } = businessPartnerPortalExtractionStepTwoQueueOptions(
      configWith({
        BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS: 7,
        BPP_EXTRACTION_STEP_TWO_BACKOFF_MS: 1234,
        // The step 1 variables must not leak into step 2.
        BPP_DOCUMENT_EXTRACTION_MAX_ATTEMPTS: 99,
        BPP_DOCUMENT_EXTRACTION_BACKOFF_MS: 99,
      }),
    );

    expect(defaultJobOptions?.attempts).toBe(7);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 1234 });
  });

  it('falls back to 5 attempts and a 2000 ms delay when the variables are absent', () => {
    const { defaultJobOptions } = businessPartnerPortalExtractionStepTwoQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.attempts).toBe(5);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 2000 });
  });

  it('applies the retention declared for the queue registry', () => {
    const { defaultJobOptions } = businessPartnerPortalExtractionStepTwoQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.removeOnComplete).toEqual(
      BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_COMPLETED_RETENTION,
    );
    expect(defaultJobOptions?.removeOnFail).toEqual(
      BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FAILED_RETENTION,
    );
  });
});

describe('businessPartnerPortalPurchaseInvoiceProcessingQueueOptions', () => {
  it('registers the processing queue under its own name', () => {
    expect(businessPartnerPortalPurchaseInvoiceProcessingQueueOptions().name).toBe(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE,
    );
    expect(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE).toBe(
      'business-partner-portal-purchase-invoice-processing',
    );
  });

  it('runs a job once: a retry would find the invoice in PROCESSING, and the timeout sweep owns a stuck one', () => {
    expect(
      businessPartnerPortalPurchaseInvoiceProcessingQueueOptions().defaultJobOptions?.attempts,
    ).toBe(1);
  });

  it('applies the retention declared for the queue registry', () => {
    const { defaultJobOptions } = businessPartnerPortalPurchaseInvoiceProcessingQueueOptions();

    expect(defaultJobOptions?.removeOnComplete).toEqual(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_COMPLETED_RETENTION,
    );
    expect(defaultJobOptions?.removeOnFail).toEqual(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_FAILED_RETENTION,
    );
  });
});

describe('businessPartnerPortalPurchaseInvoiceSendQueueOptions', () => {
  it('registers the purchase invoice send queue under its own name', () => {
    expect(businessPartnerPortalPurchaseInvoiceSendQueueOptions(configWith({})).name).toBe(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
    );
    expect(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE).toBe(
      'business-partner-portal-purchase-invoice-send',
    );
  });

  it('reads attempts and the exponential backoff delay from its own variables', () => {
    const { defaultJobOptions } = businessPartnerPortalPurchaseInvoiceSendQueueOptions(
      configWith({
        BPP_PURCHASE_INVOICE_SEND_MAX_ATTEMPTS: 7,
        BPP_PURCHASE_INVOICE_SEND_BACKOFF_MS: 1234,
        // The step 2 variables must not leak into the send queue.
        BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS: 99,
        BPP_EXTRACTION_STEP_TWO_BACKOFF_MS: 99,
      }),
    );

    expect(defaultJobOptions?.attempts).toBe(7);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 1234 });
  });

  it('falls back to 5 attempts and a 2000 ms delay when the variables are absent', () => {
    const { defaultJobOptions } = businessPartnerPortalPurchaseInvoiceSendQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.attempts).toBe(5);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 2000 });
  });

  it('applies the retention declared for the queue registry', () => {
    const { defaultJobOptions } = businessPartnerPortalPurchaseInvoiceSendQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.removeOnComplete).toEqual(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_COMPLETED_RETENTION,
    );
    expect(defaultJobOptions?.removeOnFail).toEqual(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_FAILED_RETENTION,
    );
  });
});

describe('businessPartnerPortalPurchaseInvoiceArchiveQueueOptions', () => {
  it('registers the purchase invoice archive queue under its own name', () => {
    expect(businessPartnerPortalPurchaseInvoiceArchiveQueueOptions(configWith({})).name).toBe(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE,
    );
    expect(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE).toBe(
      'business-partner-portal-purchase-invoice-archive',
    );
  });

  it('reads attempts and the exponential backoff delay from its own variables', () => {
    const { defaultJobOptions } = businessPartnerPortalPurchaseInvoiceArchiveQueueOptions(
      configWith({
        BPP_PURCHASE_INVOICE_ARCHIVE_MAX_ATTEMPTS: 7,
        BPP_PURCHASE_INVOICE_ARCHIVE_BACKOFF_MS: 1234,
        // The send variables must not leak into the archive queue.
        BPP_PURCHASE_INVOICE_SEND_MAX_ATTEMPTS: 99,
        BPP_PURCHASE_INVOICE_SEND_BACKOFF_MS: 99,
      }),
    );

    expect(defaultJobOptions?.attempts).toBe(7);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 1234 });
  });

  it('falls back to 5 attempts and a 60000 ms delay when the variables are absent', () => {
    const { defaultJobOptions } = businessPartnerPortalPurchaseInvoiceArchiveQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.attempts).toBe(5);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 60_000 });
  });

  it('applies the retention declared for the queue registry', () => {
    const { defaultJobOptions } = businessPartnerPortalPurchaseInvoiceArchiveQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.removeOnComplete).toEqual(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_COMPLETED_RETENTION,
    );
    expect(defaultJobOptions?.removeOnFail).toEqual(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_FAILED_RETENTION,
    );
  });
});

// `@nestjs/bullmq` neither exports its metadata keys nor its accessor (its package `exports` is
// "." only), so the keys are spelled as the installed version defines them.
const PROCESSOR_METADATA = 'bullmq:processor_metadata';
const WORKER_METADATA = 'bullmq:worker_metadata';

const WORKERS = [
  BusinessPartnerPortalSupplierDocumentExtractionWorker,
  BusinessPartnerPortalMailboxIngestionWorker,
  BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker,
  BusinessPartnerPortalExtractionStepTwoWorker,
  BusinessPartnerPortalPurchaseInvoiceProcessingWorker,
  BusinessPartnerPortalPurchaseInvoiceSendWorker,
  BusinessPartnerPortalPurchaseInvoiceArchiveWorker,
];

describe('businessPartnerPortalQueueDeclarations', () => {
  it('declares the seven queues with their concurrency and completed and failed retention', () => {
    expect(businessPartnerPortalQueueDeclarations).toEqual([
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
    ]);
  });

  // Worker and indicator agree: the load indicator divides by the declared concurrency, so each
  // worker must run with the concurrency its queue declares.
  it('covers one worker per declared queue', () => {
    expect(WORKERS).toHaveLength(businessPartnerPortalQueueDeclarations.length);
  });

  it.each(WORKERS.map((worker) => [worker.name, worker] as const))(
    '%s runs with the declared concurrency of its queue',
    (_name, worker) => {
      const { name: queueName } = Reflect.getMetadata(PROCESSOR_METADATA, worker);
      const { concurrency } = Reflect.getMetadata(WORKER_METADATA, worker);
      const declared = businessPartnerPortalQueueDeclarations.find(
        ({ name }) => name === queueName,
      );

      expect(declared, `declaration of "${queueName}"`).toBeDefined();
      expect(concurrency).toBe(declared?.concurrency);
    },
  );
});
