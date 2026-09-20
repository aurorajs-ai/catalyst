// =============================================================================
// TEMPORARY / THROWAWAY — provisional OData polling trigger until SAP Event
// Mesh is provisioned. DELETE THIS FILE + its provider line in
// sap-integration.module.ts + the SAP_SYNC_POLL_* env vars when EMIS is wired.
// Does NOT touch the event-driven path.
// =============================================================================

import {
  SapIntegrationSapSyncErrorSourceEnum,
  SapIntegrationSapSyncErrorStageEnum,
} from '@api/graphql.js';
import {
  SapSyncErrorService,
  SyncStateService,
} from '@app/sap-integration/application/services/index.js';
import { SapClient } from '@app/sap-integration/infrastructure/services/index.js';
import {
  SAP_EVENT_PROJECTOR_TOKEN,
  SapEvent,
  SapEventProjector,
} from '@bridges/sap-integration/index.js';
import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry, Timeout } from '@nestjs/schedule';

/** Default poll cadence (ms). Controlled by SAP_SYNC_POLL_INTERVAL_MS env var,
 *  read once at module init. Changing the env var requires a process restart.
 */
const DEFAULT_POLL_INTERVAL_MS = 900_000;

/** Safety cap on pagination pages per scan. Controlled by SAP_SYNC_POLL_MAX_PAGES env var.
 *  Guards against infinite loops when the OData service does not honor $skip/$top paging —
 *  in that case every page returns the same full set and hasMore is always true.
 *  DELETE with this file when EMIS is wired.
 */
const DEFAULT_POLL_MAX_PAGES = 1_000;

/** Minimal synthetic event threaded into project() per record. The projector ignores
 *  the event arg entirely (it only uses the raw OData record), but the port contract
 *  requires one. */
const SYNTHETIC_POLL_EVENT: SapEvent = {
  id: 'poll',
  type: 'poll',
  time: '', // filled per-tick below to carry a meaningful timestamp
  source: 'odata-polling',
  data: {},
};

/**
 * TEMPORARY full-scan OData poller for SAP BusinessPartner.
 *
 * Driven by SAP_SYNC_POLL_ENABLED (default: false).  When enabled, runs a
 * paginated full-scan of A_BusinessPartner and projects every record via the
 * same BusinessPartnerProjectorAdapter that the event-driven pipeline uses —
 * the operation is therefore idempotent.
 *
 * SAP_SYNC_POLL_INTERVAL_MS controls the cadence (default: 900000 ms / 15 min).
 * The value is read once at module init via SchedulerRegistry — a restart is
 * required to pick up a change.
 *
 * DELETE STEPS (when SAP Event Mesh / EMIS is wired):
 *   1. Delete this file (removes all SapSyncErrorService.record() calls with it;
 *      the SapSyncErrorService and SapSyncError aggregate are PERMANENT and stay).
 *   2. Remove `BusinessPartnerPollingSync` from sap-integration.module.ts providers.
 *   3. Remove SAP_SYNC_POLL_ENABLED, SAP_SYNC_POLL_INTERVAL_MS, SAP_SYNC_POLL_PAGE_SIZE
 *      from backend/.env (SOPS-encrypted copy) and any deployment config.
 */
@Injectable()
export class BusinessPartnerPollingSync implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BusinessPartnerPollingSync.name);

  constructor(
    private readonly sapClient: SapClient,
    @Inject(SAP_EVENT_PROJECTOR_TOKEN) private readonly projector: SapEventProjector,
    private readonly syncState: SyncStateService,
    private readonly sapSyncError: SapSyncErrorService,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) {}

  onModuleInit(): void {
    const intervalMs = this.configService.get<number>(
      'SAP_SYNC_POLL_INTERVAL_MS',
      DEFAULT_POLL_INTERVAL_MS,
    );

    const ref = setInterval(() => {
      void this.pollAll();
    }, intervalMs);

    // Guard against a double module init (this app's bootstrap has been observed
    // instantiating providers twice): addInterval throws on a duplicate name, which
    // would abort boot. Keep the first registration, drop this duplicate cleanly.
    try {
      this.schedulerRegistry.addInterval('sap-bp-polling', ref);
    } catch {
      clearInterval(ref);
      return;
    }

    this.logger.debug(
      `[BusinessPartnerPollingSync] polling interval registered: ${intervalMs} ms (restart to change).`,
    );
  }

  onModuleDestroy(): void {
    try {
      const ref = this.schedulerRegistry.getInterval('sap-bp-polling');
      clearInterval(ref);
      this.schedulerRegistry.deleteInterval('sap-bp-polling');
    } catch {
      // Interval was never registered (e.g. module destroyed before init completed).
    }
  }

  /** VALIDATION / UX: run one scan ~8s after boot (when enabled) instead of waiting a
   *  full interval for the first sync. Delegates to pollAll (which owns the enable gate).
   *  Part of the throwaway — deleted with this file. */
  @Timeout(8000)
  async pollOnBoot(): Promise<void> {
    await this.pollAll();
  }

  async pollAll(): Promise<void> {
    // Env gate — default OFF. Do nothing unless explicitly enabled.
    const enabled = this.configService.get<string>('SAP_SYNC_POLL_ENABLED') === 'true';
    if (!enabled) {
      return;
    }

    const pageSize = this.configService.get<number>('SAP_SYNC_POLL_PAGE_SIZE', 200);
    const maxPages = this.configService.get<number>(
      'SAP_SYNC_POLL_MAX_PAGES',
      DEFAULT_POLL_MAX_PAGES,
    );
    const connectionId = this.configService.get<string>('SAP_CONNECTION_ID') ?? null;

    const tickEvent: SapEvent = { ...SYNTHETIC_POLL_EVENT, time: new Date().toISOString() };

    let totalProjected = 0;
    let totalFailures = 0;

    try {
      let skip = 0;
      let hasMore = true;
      let pageCount = 0;

      while (hasMore) {
        // Safety cap: stop if the OData service does not honor $skip/$top paging.
        if (pageCount >= maxPages) {
          this.logger.warn(
            `[BusinessPartnerPollingSync] reached SAP_SYNC_POLL_MAX_PAGES cap (${maxPages}) — stopping scan; the OData service may not honor $skip/$top paging.`,
          );
          break;
        }

        const page = await this.sapClient.fetchCollection({
          service: 'API_BUSINESS_PARTNER',
          entitySet: 'A_BusinessPartner',
          top: pageSize,
          skip,
          expand: ['to_BusinessPartnerAddress', 'to_BusinessPartnerRole'],
          odataVersion: 'v2',
        });

        pageCount++;

        // An empty page is an explicit termination signal — no progress, stop.
        if (page.length === 0) {
          break;
        }

        // A page shorter than pageSize means we have reached the last page.
        hasMore = page.length >= pageSize;
        skip += page.length;

        for (const record of page) {
          try {
            await this.projector.project(record, tickEvent);
            totalProjected++;
          } catch (recordError) {
            // One bad record must not abort the scan — log, count, continue.
            totalFailures++;
            this.logger.error(
              `[BusinessPartnerPollingSync] project() failed for record: ${String(recordError)}`,
            );
            await this.sapSyncError.record({
              source: SapIntegrationSapSyncErrorSourceEnum.POLLING,
              entityType: 'BusinessPartner',
              stage: SapIntegrationSapSyncErrorStageEnum.PROJECT,
              errorMessage: String(recordError),
              entityKey:
                typeof (record as Record<string, unknown>)?.BusinessPartner === 'string'
                  ? ((record as Record<string, unknown>).BusinessPartner as string)
                  : null,
              payload: record,
              connectionId,
            });
          }
        }
      }

      this.logger.log(
        `[BusinessPartnerPollingSync] polled ${totalProjected} BusinessPartners, ${totalFailures} failures.`,
      );

      await this.syncState.updateSyncState(connectionId, 'BusinessPartner', true);
    } catch (scanError) {
      // Scan-level failure (e.g. network down, 401 unrecoverable).
      // Log and swallow so the interval is not killed.
      this.logger.error(
        `[BusinessPartnerPollingSync] scan failed after ${totalProjected} records: ${String(scanError)}`,
      );

      await this.sapSyncError.record({
        source: SapIntegrationSapSyncErrorSourceEnum.POLLING,
        entityType: 'BusinessPartner',
        stage: SapIntegrationSapSyncErrorStageEnum.FETCH,
        errorMessage: String(scanError),
        connectionId,
      });

      await this.syncState.updateSyncState(connectionId, 'BusinessPartner', false);
    }
  }
}
