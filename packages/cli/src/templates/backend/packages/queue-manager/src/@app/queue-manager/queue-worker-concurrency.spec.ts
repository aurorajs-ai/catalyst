/**
 * Worker and indicator agree — each registered queue's `@Processor` takes its `concurrency` from
 * the constant that QUEUE_CONCURRENCY_TOKEN publishes, so the load indicator divides by the same
 * slots the worker really runs with.
 *
 * Lives at the BC root, not under `domain/`: it imports the worker classes of other BCs, which
 * HR-BRIDGES-002 forbids for `domain/`, `application/` and `infrastructure/` files of a BC. The
 * business-partner-portal workers are imported by file because none of its barrels exports them.
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-release.worker.js';
import { BusinessPartnerPortalExtractionStepTwoWorker } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.js';
import { BusinessPartnerPortalMailboxIngestionWorker } from '@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveWorker } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingWorker } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceSendWorker } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.js';
import { BusinessPartnerPortalSupplierDocumentExtractionWorker } from '@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.js';
import { SapPullWorker, SapSyncWorker } from '@app/sap-integration/application/workers/index.js';
import { QUEUE_CONCURRENCY_TOKEN } from './domain/ports/index.js';
import { QUEUE_REGISTRY_PROVIDERS } from './queue-registry.providers.js';

// `@nestjs/bullmq` neither exports its metadata keys nor its accessor (its package `exports` is
// "." only), so the keys are spelled as the installed version defines them.
const PROCESSOR_METADATA = 'bullmq:processor_metadata';
const WORKER_METADATA = 'bullmq:worker_metadata';

const WORKERS = [
  SapSyncWorker,
  SapPullWorker,
  BusinessPartnerPortalSupplierDocumentExtractionWorker,
  BusinessPartnerPortalMailboxIngestionWorker,
  BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker,
  BusinessPartnerPortalExtractionStepTwoWorker,
  BusinessPartnerPortalPurchaseInvoiceProcessingWorker,
  BusinessPartnerPortalPurchaseInvoiceSendWorker,
  BusinessPartnerPortalPurchaseInvoiceArchiveWorker,
];

const declared = (
  QUEUE_REGISTRY_PROVIDERS.find(
    (provider) => 'provide' in provider && provider.provide === QUEUE_CONCURRENCY_TOKEN,
  ) as { useValue: Record<string, number> }
).useValue;

describe('registered workers take their concurrency from the declaration', () => {
  it('covers one worker per registered queue', () => {
    expect(WORKERS).toHaveLength(Object.keys(declared).length);
  });

  it.each(WORKERS.map((worker) => [worker.name, worker] as const))(
    '%s runs with the declared concurrency of its queue',
    (_name, worker) => {
      const { name: queueName } = Reflect.getMetadata(PROCESSOR_METADATA, worker);
      const { concurrency } = Reflect.getMetadata(WORKER_METADATA, worker);

      expect(declared[queueName], `declared concurrency of "${queueName}"`).toBeTypeOf('number');
      expect(concurrency).toBe(declared[queueName]);
    },
  );
});
