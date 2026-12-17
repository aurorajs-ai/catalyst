import {
  SapIntegrationSapSyncErrorSourceEnum,
  SapIntegrationSapSyncErrorStageEnum,
} from '@api/graphql.js';
import { SapIntegrationFindSapPullSourceByIdService } from '@app/sap-integration/sap-pull-source/index.js';
import { DRIZZLE_CONNECTION, RequestContext } from '@aurorajs.dev/core-back';
import { sapPullPendingEvent } from '@bridges/sap-integration/sap-pull-record/index.js';
import { SAP_PULL_CONCURRENCY, SAP_PULL_QUEUE } from '@config/bullmq/index.js';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Job } from 'bullmq';
import { SapPullStageError } from '../services/sap-pull-delta.js';
import { SapPullExtractorService } from '../services/sap-pull-extractor.service.js';
import { SapSyncErrorService } from '../services/sap-sync-error.service.js';
import { SyncStateService } from '../services/sync-state.service.js';
import { sapPullLockKey } from './sap-pull-lock.js';

export interface SapPullJobPayload {
  sourceId: string;
}

/** Structural slice of a checked-out `pg.PoolClient`, so tests need no live Postgres. */
interface SapPullLockClient {
  query(queryText: string, params?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
  release(err?: Error | boolean): void;
}

interface SapPullRawSqlConnection {
  $client: { connect(): Promise<SapPullLockClient> };
}

/**
 * BullMQ processor of the `sap-pull` queue (design D16): per-source session lock, delegation
 * to the extractor, doorbell, unlock.
 *
 * The lock is a SESSION lock on a dedicated client because a full load runs for a long time
 * and must stay outside any transaction (same discipline as `NorthwindStockScheduler`).
 */
@Injectable()
@Processor(SAP_PULL_QUEUE, { concurrency: SAP_PULL_CONCURRENCY })
export class SapPullWorker extends WorkerHost {
  private readonly logger = new Logger(SapPullWorker.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: SapPullRawSqlConnection,
    private readonly extractor: SapPullExtractorService,
    private readonly findSourceById: SapIntegrationFindSapPullSourceByIdService,
    private readonly eventEmitter: EventEmitter2,
    private readonly syncState: SyncStateService,
    private readonly sapSyncError: SapSyncErrorService,
    private readonly configService: ConfigService,
  ) {
    super();
  }

  async process(job: Job<SapPullJobPayload>): Promise<void> {
    await RequestContext.runFromJob(job.data, async () => {
      const { sourceId } = job.data;
      const lockKey = sapPullLockKey(sourceId);

      const client = await this.db.$client.connect();
      let unlockError: Error | undefined;
      try {
        const lock = await client.query('SELECT pg_try_advisory_lock($1, $2) AS acquired', lockKey);

        if (lock.rows[0]?.acquired !== true) {
          this.logger.debug(`Pull source "${sourceId}" is being extracted elsewhere — skipping.`);
          return;
        }

        let extractionError: unknown;
        let failed = false;
        try {
          await this.extractor.extract(sourceId);
        } catch (error) {
          failed = true;
          extractionError = error;
        }

        // The doorbell carries no claim of success: rows stored before a failure are valid.
        // A doorbell failure must not skip the unlock below, so it surfaces only after it.
        let doorbellError: unknown;
        let doorbellFailed = false;
        try {
          const source = await this.findSourceById.main(sourceId);
          if (source) this.eventEmitter.emit(sapPullPendingEvent(source.businessObjectCode));
        } catch (error) {
          doorbellFailed = true;
          doorbellError = error;
        }

        // Not a `finally` that throws: an unlock failure must never replace the extraction error.
        try {
          await client.query('SELECT pg_advisory_unlock($1, $2)', lockKey);
        } catch (error) {
          unlockError = error instanceof Error ? error : new Error(String(error));
        }

        if (failed) throw extractionError;
        if (doorbellFailed) throw doorbellError;
        if (unlockError) throw unlockError;
      } finally {
        // Releasing WITH an error destroys the connection: a pooled session that may still hold
        // the lock would make every other instance see the source as busy forever.
        client.release(unlockError);
      }
    });
  }

  /**
   * Fires on every failed attempt, in-process, so the `SapPullStageError` arrives intact.
   * Only the last attempt writes monitoring rows; a retry will re-read from the watermark.
   */
  @OnWorkerEvent('failed')
  async onWorkerFailed(job: Job<SapPullJobPayload> | undefined, error: Error): Promise<void> {
    if (!job?.data?.sourceId) {
      this.logger.error(`onWorkerFailed: job has no sourceId. error=${error.message}`);
      return;
    }

    const maxAttempts = job.opts?.attempts ?? 1;
    if (job.attemptsMade < maxAttempts) {
      this.logger.warn(
        `Pull source "${job.data.sourceId}" failed (attempt ${job.attemptsMade}/${maxAttempts}): ` +
          `${error.message} — BullMQ will retry.`,
      );
      return;
    }

    // Nest binds this with a plain `.on()`: a rejection here would never be awaited.
    try {
      // The failed hook runs outside any context: restore the job's, as process() does.
      await RequestContext.runFromJob(job.data, async () => {
        const source = await this.findSourceById.main(job.data.sourceId);
        if (!source) {
          this.logger.error(
            `Pull source "${job.data.sourceId}" exhausted its retries but no longer exists: ${error.message}`,
          );
          return;
        }

        const connectionId = this.configService.get<string>('SAP_CONNECTION_ID') ?? null;
        await this.syncState.updateSyncState(connectionId, source.businessObjectCode, false);
        await this.sapSyncError.record({
          source: SapIntegrationSapSyncErrorSourceEnum.POLLING,
          // An error born outside the extractor (lock, connection) is not a SAP read.
          stage:
            error instanceof SapPullStageError
              ? error.stage
              : SapIntegrationSapSyncErrorStageEnum.PROJECT,
          entityType: source.businessObjectCode,
          entityKey: null,
          errorMessage: error.message,
          connectionId,
        });
      });
    } catch (handlerError) {
      this.logger.error(
        `Pull source "${job.data.sourceId}": recording the failure "${error.message}" failed: ` +
          `${handlerError instanceof Error ? handlerError.message : String(handlerError)}`,
      );
    }
  }
}
