import {
  SapIntegrationSapSyncErrorSourceEnum,
  SapIntegrationSapSyncErrorStageEnum,
} from '@api/graphql.js';
import { SapClient, mergeSpecs } from '@app/sap-integration/infrastructure/services/index.js';
import { KeyedHandlerRegistry } from '@aurora/modules/handler-registry/index.js';
import { RequestContext } from '@aurorajs.dev/core-back';
import type { SapEvent, SapEventProjector } from '@bridges/sap-integration/sap-event/index.js';
import { SAP_SYNC_CONCURRENCY, SAP_SYNC_QUEUE } from '@config/bullmq/index.js';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EventLogService } from '../services/event-log.service.js';
import { SapSyncErrorService } from '../services/sap-sync-error.service.js';
import { SyncStateService } from '../services/sync-state.service.js';

/** Job payload shape — extends the CloudEvents SapEvent envelope with infrastructure fields. */
export interface SapSyncJobPayload {
  event: SapEvent;
  /** SAP_CONNECTION_ID env label threaded by the scheduler/consumer; null when env var is unset. */
  connectionId: string | null;
}

/**
 * Returns true when the CloudEvent type ends with ".Deleted.v1".
 * Per the SAP event model, Deleted events carry only the entity key and the
 * object no longer exists in OData — fetching would return 404 (D9).
 */
function isDeleted(event: SapEvent): boolean {
  return event.type.endsWith('.Deleted.v1');
}

/**
 * Extracts the first string value from event.data as the entity key.
 *
 * SAP notification-only events carry exactly the key fields in `data`
 * (e.g. `{ BusinessPartner: "1000667" }`). The first value is the primary
 * key used by the projector's remove() method.
 *
 * Returns null if data has no string values — callers must skip remove()
 * rather than passing a fabricated key (UUID or similar) that would silently
 * no-op or delete the wrong row (F9).
 */
function keyOf(event: SapEvent): string | null {
  const entries = Object.values(event.data);
  const first = entries.find((v) => typeof v === 'string');
  return typeof first === 'string' ? first : null;
}

/**
 * BullMQ worker for the SAP sync queue.
 *
 * Orchestrates the multi-method projector contract (D6):
 *  1. Resolve projectors by event type via KeyedHandlerRegistry (fan-out).
 *  2. If no projectors → log and return (no fetch, no state change).
 *  3. Deleted branch → extract key; if no usable key, log warning and skip remove (F9).
 *     Otherwise remove(key, event) on each projector, no OData fetch (D9).
 *  4. Created/Changed branch → mergeSpecs → ONE fetch → project(raw, event) on each.
 *  5. On success → markProcessed + updateSyncState(connectionId, entityType, true).
 *  6. Any throw propagates → BullMQ retries (idempotent upsert makes retry safe — D3).
 *  7. On exhausted retries → onWorkerFailed hook → markDeadLettered + updateSyncState(_, _, false)
 *     + sapSyncError.record(...) for observability (W2).
 *
 * connectionId is read from the job payload: it is the SAP_CONNECTION_ID env label
 * threaded by the scheduler/consumer at enqueue time (no DB resolve). This threads the
 * monitoring filter through the whole pipeline without mutating the canonical SapEvent
 * CloudEvents type.
 *
 * Test strategy: dispatch() and onWorkerFailed() are public methods tested
 * directly without TestingModule, so their unit tests need no real BullMQ/Redis
 * connection.
 */
@Injectable()
@Processor(SAP_SYNC_QUEUE, { concurrency: SAP_SYNC_CONCURRENCY })
export class SapSyncWorker extends WorkerHost {
  private readonly logger = new Logger(SapSyncWorker.name);

  constructor(
    private readonly registry: KeyedHandlerRegistry<SapEventProjector>,
    private readonly sap: SapClient,
    private readonly eventLog: EventLogService,
    private readonly syncState: SyncStateService,
    private readonly sapSyncError: SapSyncErrorService,
  ) {
    super();
  }

  /**
   * BullMQ entry-point — delegates to dispatch() for testability.
   *
   * BullMQ `attemptsMade` semantics (verified from bullmq@6.5.1 source):
   * Inside process(job), moveToCompleted has NOT yet run, so attemptsMade reflects
   * prior completed attempts (0 on first attempt, 1 after first retry, etc.).
   * We pass `job.attemptsMade + 1` to capture the current attempt as a 1-indexed
   * human-readable count ("1 attempt", "3 attempts").
   */
  async process(job: Job<SapSyncJobPayload>): Promise<void> {
    await RequestContext.runFromJob(job.data, async () => {
      await this.dispatch(job.data.event, job.data.connectionId ?? null, job.attemptsMade + 1);
    });
  }

  /**
   * Core dispatch logic — extracted so tests can call it directly without
   * wiring a real @Processor/BullMQ worker.
   *
   * @param attemptsMade - The 1-indexed attempt count to record on success.
   *   Defaults to 1 (direct-call test seam — no BullMQ Job object available).
   */
  async dispatch(
    event: SapEvent,
    connectionId: string | null = null,
    attemptsMade: number = 1,
  ): Promise<void> {
    const projectors = this.registry.resolveAll(event.type);

    if (projectors.length === 0) {
      this.logger.log(`[SapSyncWorker] No projector for event type "${event.type}" — discarding.`);
      return;
    }

    if (isDeleted(event)) {
      const key = keyOf(event);
      if (key === null) {
        // F9: no usable key in data — skip remove to avoid fabricating a wrong key.
        this.logger.warn(
          `[SapSyncWorker] Deleted event "${event.id}" type="${event.type}" has no extractable key ` +
            `— skipping projector remove() to avoid incorrect deletion.`,
        );
      } else {
        for (const p of projectors) {
          await p.remove(key, event);
        }
      }
    } else {
      const spec = mergeSpecs(projectors.map((p) => p.fetchSpec(event)));
      const raw = await this.sap.fetch(spec);
      for (const p of projectors) {
        await p.project(raw, event);
      }
    }

    await this.eventLog.markProcessed(event.id, attemptsMade);
    await this.syncState.updateSyncState(connectionId, event.type, true);

    this.logger.log(
      `[SapSyncWorker] Event "${event.id}" type="${event.type}" projected successfully.`,
    );
  }

  /**
   * BullMQ worker-level failed hook — fires on every failure attempt.
   * Only dead-letters when retries are exhausted (attemptsMade >= opts.attempts).
   * For transient failures, logs and lets BullMQ schedule the next retry.
   *
   * On exhaustion, records a SapSyncError row (W2/D5) for observability.
   * stage defaults to PROJECT — the worker cannot distinguish fetch vs. project
   * errors from the BullMQ error alone; the error originated before this hook ran.
   * A SapClient error would have been thrown during this.sap.fetch() (FETCH stage);
   * a projector error during p.project() (PROJECT stage). Without richer error
   * tagging on the job itself, PROJECT is the safer default (most failures at
   * exhaustion are projection/mapping errors, not transient network issues).
   */
  @OnWorkerEvent('failed')
  async onWorkerFailed(job: Job<SapSyncJobPayload> | undefined, error: Error): Promise<void> {
    if (!job?.data?.event) {
      this.logger.error(
        `[SapSyncWorker] onWorkerFailed: job has no event data. error=${error.message}`,
      );
      return;
    }

    const { event, connectionId } = job.data;
    const maxAttempts = job.opts?.attempts ?? 1;
    const exhausted = job.attemptsMade >= maxAttempts;

    if (!exhausted) {
      this.logger.warn(
        `[SapSyncWorker] Transient failure for event "${event.id}" type="${event.type}" ` +
          `(attempt ${job.attemptsMade}/${maxAttempts}): ${error.message} — BullMQ will retry.`,
      );
      return;
    }

    // The failed hook runs outside any context: restore the job's, as process() does.
    await RequestContext.runFromJob(job.data, async () => {
      this.logger.error(
        `[SapSyncWorker] Job exhausted for event "${event.id}" type="${event.type}": ${error.message}`,
      );

      // job.attemptsMade is already the real 1-indexed count when onWorkerFailed fires:
      // BullMQ increments it inside moveToFailed() BEFORE emitting the 'failed' event.
      await this.eventLog.markDeadLettered(event.id, job.attemptsMade);
      await this.syncState.updateSyncState(connectionId ?? null, event.type, false);

      // W2/D5: persist error detail for the Sync Errors dashboard.
      // sapSyncError.record() is log-and-swallow — a write failure here never
      // causes a retry or breaks the dead-letter flow.
      await this.sapSyncError.record({
        source: SapIntegrationSapSyncErrorSourceEnum.EVENT_MESH,
        entityType: event.type,
        entityKey: keyOf(event),
        stage: SapIntegrationSapSyncErrorStageEnum.PROJECT,
        errorMessage: error.message,
        payload: event,
        eventId: event.id,
        connectionId: connectionId ?? null,
      });
    });
  }
}
