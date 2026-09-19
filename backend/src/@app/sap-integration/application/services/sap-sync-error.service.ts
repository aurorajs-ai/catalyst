import {
  SapIntegrationSapSyncErrorSourceEnum,
  SapIntegrationSapSyncErrorStageEnum,
} from '@api/graphql.js';
import { SapIntegrationCreateSapSyncErrorService } from '@app/sap-integration/sap-sync-error/index.js';
import { uuid } from '@aurorajs.dev/core-back';
import { Injectable, Logger } from '@nestjs/common';

/** Maximum byte-length for persisted errorMessage (guards against huge stack traces). */
const MAX_ERROR_MESSAGE_LENGTH = 4096;

/**
 * Input record for SapSyncErrorService.record().
 * Required fields: source, entityType, stage, errorMessage.
 * Nullable fields default to null when absent.
 */
export interface SapSyncErrorInput {
  source: SapIntegrationSapSyncErrorSourceEnum;
  entityType: string;
  stage: SapIntegrationSapSyncErrorStageEnum;
  errorMessage: string;
  entityKey?: string | null;
  payload?: unknown;
  eventId?: string | null;
  connectionId?: string | null;
}

/**
 * Thin writer for SapSyncError rows.
 *
 * Mirrors the SyncStateService pattern (D4 in design.md):
 *  - Injects the generated SapIntegrationCreateSapSyncErrorService.
 *  - Builds the row: uuid() id, occurredAt = now, fields from input.
 *  - Log-and-swallow on failure: a write error MUST NOT throw to the caller.
 *    Observability infra is non-load-bearing; a missing error row (degraded
 *    observability) is always preferable to a stuck/retried job.
 *
 * SapSyncError is append-only (create-only), so there is no read-modify-write
 * race — concurrent workers safely produce independent rows.
 */
@Injectable()
export class SapSyncErrorService {
  private readonly logger = new Logger(SapSyncErrorService.name);

  constructor(private readonly createService: SapIntegrationCreateSapSyncErrorService) {}

  /**
   * Persists one SapSyncError row from the given input.
   *
   * errorMessage is truncated to MAX_ERROR_MESSAGE_LENGTH characters so that
   * a huge stack trace does not bloat the row or exceed column limits.
   *
   * Always resolves (void) — any write failure is caught, logged, and swallowed.
   */
  async record(input: SapSyncErrorInput): Promise<void> {
    const truncatedMessage =
      input.errorMessage.length > MAX_ERROR_MESSAGE_LENGTH
        ? input.errorMessage.slice(0, MAX_ERROR_MESSAGE_LENGTH)
        : input.errorMessage;

    try {
      await this.createService.main({
        id: uuid(),
        source: input.source,
        entityType: input.entityType,
        stage: input.stage,
        errorMessage: truncatedMessage,
        entityKey: input.entityKey ?? null,
        payload: input.payload ?? null,
        eventId: input.eventId ?? null,
        connectionId: input.connectionId ?? null,
        occurredAt: new Date().toISOString(),
      });
    } catch (error) {
      // SapSyncError is observability infrastructure — a failure here MUST NOT
      // cause the worker or poller to retry. Log and swallow.
      this.logger.error(
        `[SapSyncErrorService] record failed for source="${input.source}" ` +
          `entityType="${input.entityType}" stage="${input.stage}": ${String(error)}`,
      );
    }
  }
}
