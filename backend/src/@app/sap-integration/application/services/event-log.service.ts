import { SapIntegrationSapEventLogStatusEnum } from '@api/graphql';
import {
  SapIntegrationFindSapEventLogService,
  SapIntegrationUpdateSapEventLogByIdService,
} from '@app/sap-integration/sap-event-log';
import { Operator } from '@aurorajs.dev/core-back';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Focused state-mutation service for SapEventLog entries.
 *
 * Called by SapSyncWorker at the end of each job:
 *  - markProcessed: sets status=PROCESSED, records the real attempt count, and
 *    timestamps the terminal transition (success path)
 *  - markDeadLettered: sets status=DEAD_LETTERED, records the real attempt count,
 *    and timestamps the terminal transition (exhausted path)
 *
 * Both methods receive `attempts` — the real BullMQ `job.attemptsMade` value
 * captured at the terminal transition. This makes "succeeded on attempt N" (a
 * soft-failure health signal) observable for the monitoring panel.
 *
 * NULL `lastAttemptAt` means RECEIVED with no terminal attempt yet (the job is
 * still in-flight or waiting). Transient failures do NOT write to the DB — the
 * in-flight mechanics are BullMQ's concern (D1, D2 in design.md).
 *
 * Both operations use find-then-update so the id PK (UUID) is resolved from
 * the eventId natural key. eventId is the CloudEvents `id` field used as
 * idempotency key (D3).
 *
 * @rule BR-SAP-EVENT-LOG-001 — durable outcome recording semantics (real
 *   attempts + lastAttemptAt at the terminal transition; status discriminates).
 */
@Injectable()
export class EventLogService {
  private readonly logger = new Logger(EventLogService.name);

  constructor(
    private readonly findService: SapIntegrationFindSapEventLogService,
    private readonly updateByIdService: SapIntegrationUpdateSapEventLogByIdService,
  ) {}

  /**
   * Marks the EventLog row for the given CloudEvent id as PROCESSED.
   *
   * @param eventId - The CloudEvents `id` field (idempotency key).
   * @param attempts - The real BullMQ `job.attemptsMade` at the success transition
   *   (i.e., `job.attemptsMade + 1` from inside `process(job)`, because BullMQ
   *   increments `attemptsMade` only after `moveToCompleted` returns).
   *   Defaults to 1 (direct-call test seam — no BullMQ Job object available).
   *
   * If no row is found (should not happen in normal flow), logs a warning
   * and returns without throwing — the projection already succeeded.
   */
  async markProcessed(eventId: string, attempts: number = 1): Promise<void> {
    const row = await this.findService.main({ where: { eventId: { [Operator.eq]: eventId } } });
    if (!row) {
      this.logger.warn(`[EventLogService] markProcessed: no row found for eventId="${eventId}"`);
      return;
    }

    await this.updateByIdService.main({
      id: row.id,
      status: SapIntegrationSapEventLogStatusEnum.PROCESSED,
      attempts,
      lastAttemptAt: new Date().toISOString(),
    });
  }

  /**
   * Marks the EventLog row for the given CloudEvent id as DEAD_LETTERED.
   *
   * @param eventId - The CloudEvents `id` field (idempotency key).
   * @param attempts - The real BullMQ `job.attemptsMade` at the exhaustion transition.
   *   BullMQ increments `attemptsMade` inside `moveToFailed` BEFORE emitting the
   *   'failed' event, so the value received in `onWorkerFailed` is already the
   *   1-indexed real count — store it directly, no `+1` needed.
   *   Defaults to 1 (direct-call test seam).
   */
  async markDeadLettered(eventId: string, attempts: number = 1): Promise<void> {
    const row = await this.findService.main({ where: { eventId: { [Operator.eq]: eventId } } });
    if (!row) {
      this.logger.warn(`[EventLogService] markDeadLettered: no row found for eventId="${eventId}"`);
      return;
    }

    await this.updateByIdService.main({
      id: row.id,
      status: SapIntegrationSapEventLogStatusEnum.DEAD_LETTERED,
      attempts,
      lastAttemptAt: new Date().toISOString(),
    });
  }
}
