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
 *  - markProcessed: sets status=PROCESSED after a successful projection run
 *  - markDeadLettered: sets status=DEAD_LETTERED and bumps attempts when
 *    BullMQ exhausts all retries (onWorkerFailed hook)
 *
 * Both operations use find-then-update so the id PK (UUID) is resolved from
 * the eventId natural key. eventId is the CloudEvents `id` field used as
 * idempotency key (D3).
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
   * If no row is found (should not happen in normal flow), logs a warning
   * and returns without throwing — the projection already succeeded.
   */
  async markProcessed(eventId: string): Promise<void> {
    const row = await this.findService.main({ where: { eventId: { [Operator.eq]: eventId } } });
    if (!row) {
      this.logger.warn(`[EventLogService] markProcessed: no row found for eventId="${eventId}"`);
      return;
    }

    await this.updateByIdService.main({
      id: row.id,
      status: SapIntegrationSapEventLogStatusEnum.PROCESSED,
    });
  }

  /**
   * Marks the EventLog row for the given CloudEvent id as DEAD_LETTERED
   * and increments the attempts counter.
   */
  async markDeadLettered(eventId: string): Promise<void> {
    const row = await this.findService.main({ where: { eventId: { [Operator.eq]: eventId } } });
    if (!row) {
      this.logger.warn(`[EventLogService] markDeadLettered: no row found for eventId="${eventId}"`);
      return;
    }

    await this.updateByIdService.main({
      id: row.id,
      status: SapIntegrationSapEventLogStatusEnum.DEAD_LETTERED,
      attempts: (row.attempts ?? 0) + 1,
      lastAttemptAt: new Date().toISOString(),
    });
  }
}
