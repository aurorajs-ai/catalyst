import {
  SapIntegrationCreateSapSyncStateService,
  SapIntegrationFindSapSyncStateService,
  SapIntegrationUpdateSapSyncStateByIdService,
} from '@app/sap-integration/sap-sync-state';
import { Operator, uuid } from '@aurorajs.dev/core-back';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Focused state-mutation service for SapSyncState rows.
 *
 * SapSyncState tracks the aggregated sync health per (connectionId, entityType)
 * pair. Each successful job increments processedCount and refreshes lastSyncAt;
 * each dead-lettered job increments failedCount.
 *
 * UNIQUE(connectionId, entityType) constraint:
 *   A deferred migration (W2) will add a proper composite-unique constraint.
 *   Until then we use find-by-both-fields + create-if-absent to approximate
 *   the invariant. The read-then-write is not atomic — a concurrent second worker
 *   on the same (connectionId, entityType) pair could produce a duplicate row.
 *   Accepted inaccuracy: the SAP sync queue processes one job at a time per
 *   queue by default, making the race window very narrow in practice. When W2
 *   lands, switch the create path to an upsert (findOrCreate / ON CONFLICT DO UPDATE)
 *   keyed by the composite constraint to make the increment atomic.
 *
 * F13: uses uuid() from @aurorajs.dev/core-back (consistent with the rest of the
 * project) instead of require('node:crypto').randomUUID.
 */
@Injectable()
export class SyncStateService {
  private readonly logger = new Logger(SyncStateService.name);

  constructor(
    private readonly findService: SapIntegrationFindSapSyncStateService,
    private readonly createService: SapIntegrationCreateSapSyncStateService,
    private readonly updateByIdService: SapIntegrationUpdateSapSyncStateByIdService,
  ) {}

  /**
   * Finds or creates the SapSyncState row for (connectionId, entityType),
   * then increments processedCount (success=true) or failedCount (success=false).
   * Sets lastSyncAt on success.
   */
  async updateSyncState(
    connectionId: string | null | undefined,
    entityType: string,
    success: boolean,
  ): Promise<void> {
    try {
      const existing = await this.findService.main({
        where: {
          entityType: { [Operator.eq]: entityType },
          ...(connectionId != null && { connectionId: { [Operator.eq]: connectionId } }),
        },
      });

      if (existing) {
        await this.updateByIdService.main({
          id: existing.id,
          ...(success
            ? {
                processedCount: (existing.processedCount ?? 0) + 1,
                lastSyncAt: new Date().toISOString(),
              }
            : {
                failedCount: (existing.failedCount ?? 0) + 1,
              }),
        });
      } else {
        await this.createService.main({
          id: uuid(),
          entityType,
          connectionId: connectionId ?? null,
          processedCount: success ? 1 : 0,
          failedCount: success ? 0 : 1,
          lastSyncAt: success ? new Date().toISOString() : null,
        });
      }
    } catch (error) {
      // SyncState is observability infrastructure — a failure here MUST NOT
      // cause the job to retry. Log and swallow.
      this.logger.error(
        `[SyncStateService] updateSyncState failed for entityType="${entityType}": ${String(error)}`,
      );
    }
  }
}
