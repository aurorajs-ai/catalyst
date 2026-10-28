/**
 * Load spec — AC#3 of T-161: the queues process the daily peak without accumulating delay.
 *
 * Receives `LOAD_PEAK_DOCUMENTS` supplier documents in one burst through the real reception
 * service (OCR and step two simulated, see `load-app.ts`), waits until the extraction queue and
 * every queue it feeds are drained, and reports the drain time plus per-job wait and processing
 * times. Prints a table and writes a JSON result file. Not a behaviour test.
 *
 * The documents, invoices and the legal entity it creates stay in the throwaway database (see
 * ../README.md): recreate the database copy between runs you want to compare from a clean state.
 */
import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import {
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
  ToolsKeyValueTypeEnum,
} from '@api/graphql.js';
import { businessPartnerPortalLegalEntityTable } from '@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.schema.js';
import { BusinessPartnerPortalExtractionStepTwoWorker } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveWorker } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingWorker } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceSendWorker } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.js';
import { BusinessPartnerPortalSupplierDocumentExtractionWorker } from '@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.js';
import { BusinessPartnerPortalSupplierDocumentReceptionService } from '@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-reception.service.js';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/ports/index.js';
import {
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
} from '@config/bullmq/index.js';
import { getQueueToken, type WorkerHost } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { readLoadConfig } from '../shared/load-config.js';
import { assertLoadInfrastructure } from '../shared/load-infrastructure-guard.js';
import {
  writeLoadResult,
  type DocumentExtractionQueueLoadResults,
} from '../shared/load-results.js';
import { formatStatsTable, summarize, type LoadStats } from '../shared/load-stats.js';
import { loadTagOf } from './invoice-dataset.builder.js';
import { createLoadApp, readPostgresVersion, type LoadApp } from './load-app.js';

const POLL_INTERVAL_MS = 1000;
const IDLE_POLLS_REQUIRED = 3;
const RECEPTION_CHUNK = 25;
const PIPELINE: Array<{ name: string; worker: abstract new (...args: never[]) => WorkerHost }> = [
  {
    name: BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE,
    worker: BusinessPartnerPortalSupplierDocumentExtractionWorker,
  },
  {
    name: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
    worker: BusinessPartnerPortalExtractionStepTwoWorker,
  },
  {
    name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE,
    worker: BusinessPartnerPortalPurchaseInvoiceProcessingWorker,
  },
  {
    name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
    worker: BusinessPartnerPortalPurchaseInvoiceSendWorker,
  },
  {
    name: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE,
    worker: BusinessPartnerPortalPurchaseInvoiceArchiveWorker,
  },
];

assertLoadInfrastructure(process.env);
const config = readLoadConfig(process.env);
const runKey = randomUUID().slice(0, 8);
const tag = loadTagOf(runKey);

describe('document extraction queues — load', () => {
  let loadApp: LoadApp;
  let queues: Array<{ name: string; queue: Queue }> = [];
  let results: DocumentExtractionQueueLoadResults | undefined;
  const concurrency: Record<string, number> = {};

  const isDrained = async (): Promise<boolean> => {
    for (const { queue } of queues) {
      const counts = await queue.getJobCounts(
        'waiting',
        'active',
        'delayed',
        'prioritized',
        'waiting-children',
      );
      if (Object.values(counts).some((count) => count > 0)) {
        return false;
      }
    }

    return true;
  };

  /** Seeds the three thresholds the extraction worker reads, when the database copy lacks them. */
  const ensureExtractionConfig = async (): Promise<void> => {
    const keyValue = loadApp.moduleRef.get<IToolsKeyValueConfig>(TOOLS_KEY_VALUE_CONFIG, {
      strict: false,
    });
    const defaults = [
      [BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_DISCARD_THRESHOLD, 0.5],
      [BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_DOUBT_THRESHOLD, 0.8],
      [
        BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONFIDENCE_THRESHOLD,
        0.8,
      ],
    ] as const;

    for (const [key, value] of defaults) {
      if ((await keyValue.getKeyValue(key)) === null) {
        await keyValue.setKeyValue(key, value, ToolsKeyValueTypeEnum.NUMBER);
      }
    }
  };

  const createLegalEntity = async (): Promise<string> => {
    const id = randomUUID();
    await loadApp.db.insert(businessPartnerPortalLegalEntityTable).values({
      id,
      code: `${tag}-LE0`,
      name: 'LOAD Entity',
      legalName: 'LOAD Entity S.L.',
      tin: 'B90000000',
      countryId: randomUUID(),
      isActive: true,
    });

    return id;
  };

  const receiveBurst = async (legalEntityId: string): Promise<void> => {
    const reception = loadApp.moduleRef.get(BusinessPartnerPortalSupplierDocumentReceptionService, {
      strict: false,
    });
    const ids = Array.from({ length: config.peakDocuments }, () => randomUUID());

    // Chunks keep the connection pool from starving; the whole burst still lands in seconds.
    for (let start = 0; start < ids.length; start += RECEPTION_CHUNK) {
      await Promise.all(
        ids.slice(start, start + RECEPTION_CHUNK).map((id) =>
          reception.main({
            id,
            legalEntityId,
            receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.EMAIL,
            status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
            file: {
              id,
              originFilename: 'load.pdf',
              filename: `${id}.pdf`,
              mimetype: 'application/pdf',
              extension: '.pdf',
              relativePathSegments: ['load'],
              isUploaded: true,
            },
            fileHash: randomUUID().replaceAll('-', ''),
            notes: tag,
            retryCount: 0,
            isArchived: false,
          }),
        ),
      );
    }
  };

  const measure = async (burstStart: number): Promise<DocumentExtractionQueueLoadResults> => {
    const perQueue: DocumentExtractionQueueLoadResults['queues'] = {};
    let lastFinished = burstStart;
    let extractionLastFinished = burstStart;
    let failedTotal = 0;

    for (const { name, queue } of queues) {
      const jobs = (await queue.getJobs(['completed', 'failed'], 0, -1)).filter(
        (job) => job.timestamp >= burstStart,
      );
      const finished = jobs.filter((job) => job.processedOn && job.finishedOn);
      const queueWaits = finished.map((job) => (job.processedOn ?? 0) - job.timestamp);
      const queueProcessing = finished.map((job) => (job.finishedOn ?? 0) - (job.processedOn ?? 0));
      // A job that failed an attempt and completed on retry keeps `failedReason`: count only the
      // jobs that ended in the failed set.
      const failed = (await queue.getJobs(['failed'], 0, -1)).filter(
        (job) => job.timestamp >= burstStart,
      ).length;

      failedTotal += failed;
      for (const job of finished) {
        lastFinished = Math.max(lastFinished, job.finishedOn ?? 0);
        if (name === BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE) {
          extractionLastFinished = Math.max(extractionLastFinished, job.finishedOn ?? 0);
        }
      }
      perQueue[name] = {
        jobs: jobs.length,
        failed,
        waitMs: queueWaits.length > 0 ? summarize(queueWaits) : null,
        processingMs: queueProcessing.length > 0 ? summarize(queueProcessing) : null,
      };
    }

    const drainTimeMs = lastFinished - burstStart;

    return {
      documents: config.peakDocuments,
      drainTimeMs,
      extractionDrainTimeMs: extractionLastFinished - burstStart,
      documentsPerMinute: Math.round((config.peakDocuments / (drainTimeMs / 60_000)) * 10) / 10,
      failedJobs: failedTotal,
      queues: perQueue,
    };
  };

  beforeAll(async () => {
    loadApp = await createLoadApp(config);
    queues = PIPELINE.map(({ name }) => ({
      name,
      queue: loadApp.moduleRef.get<Queue>(getQueueToken(name), { strict: false }),
    }));
    for (const { name, worker } of PIPELINE) {
      concurrency[name] = loadApp.moduleRef.get(worker, { strict: false }).worker.concurrency;
    }
    await ensureExtractionConfig();
  }, 600_000);

  afterAll(async () => {
    if (!loadApp) {
      return;
    }

    if (results) {
      const rows = (pick: 'waitMs' | 'processingMs') =>
        Object.entries(results?.queues ?? {})
          .filter(([, queue]) => queue[pick] !== null)
          .map(([name, queue]) => ({ label: name, stats: queue[pick] as LoadStats }));

      console.log(
        `\n${results.documents} documents: pipeline drained in ${(results.drainTimeMs / 1000).toFixed(1)} s ` +
          `(extraction queue in ${(results.extractionDrainTimeMs / 1000).toFixed(1)} s), ` +
          `${results.documentsPerMinute} documents/min, ${results.failedJobs} failed jobs`,
      );
      console.log('\nWait in queue (ms, processedOn - timestamp)\n');
      console.log(formatStatsTable(rows('waitMs')));
      console.log('\nProcessing time (ms, finishedOn - processedOn)\n');
      console.log(formatStatsTable(rows('processingMs')));

      const path = writeLoadResult(
        'document-extraction-queue',
        {
          postgresVersion: await readPostgresVersion(loadApp.db),
          config,
          queueConcurrency: concurrency,
        },
        results,
      );
      console.log(`\nResult written to ${path}`);
    }

    await loadApp.close();
  }, 600_000);

  it(
    'drains the daily peak through every queue',
    async () => {
      const legalEntityId = await createLegalEntity();
      const burstStart = Date.now();

      await receiveBurst(legalEntityId);

      const extraction = queues[0].queue;
      const deadline = Date.now() + config.queueTimeoutMs;
      let idlePolls = 0;
      while (idlePolls < IDLE_POLLS_REQUIRED) {
        if (Date.now() > deadline) {
          throw new Error(
            `The queues did not drain within ${config.queueTimeoutMs} ms: ${JSON.stringify(
              await extraction.getJobCounts(),
            )}`,
          );
        }
        await sleep(POLL_INTERVAL_MS);
        idlePolls = (await isDrained()) ? idlePolls + 1 : 0;
      }

      results = await measure(burstStart);
    },
    config.queueTimeoutMs + 120_000,
  );
});
