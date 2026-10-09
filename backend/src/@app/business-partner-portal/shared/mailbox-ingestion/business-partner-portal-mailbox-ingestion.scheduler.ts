import { BusinessPartnerPortalGetLegalEntitiesService } from '@app/business-partner-portal/legal-entity/application/get/business-partner-portal-get-legal-entities.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Queue } from 'bullmq';
import { sql, type SQL } from 'drizzle-orm';

import {
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_JOB_NAME,
  type BusinessPartnerPortalMailboxIngestionJobPayload,
} from './business-partner-portal-mailbox-ingestion.types.js';

/**
 * PostgreSQL advisory lock ID reserved exclusively for this scheduler (the others in the app:
 * NorthwindStockScheduler 674519283, TokenRetentionService 982374871).
 */
const MAILBOX_INGESTION_LOCK_ID = 531847206;

const JOB_STATES_STILL_RUNNING = ['active', 'waiting', 'delayed', 'prioritized'] as const;

const MINUTE_MS = 60_000;

/**
 * Minimal raw-SQL surface this scheduler needs from the Drizzle connection, structural so unit
 * tests mock it without a live Postgres (same shape the token retention service declares).
 */
export interface BusinessPartnerPortalRawSqlConnection {
  execute<TRow extends Record<string, unknown> = Record<string, unknown>>(
    query: SQL,
  ): Promise<{ rows: TRow[] }>;
  transaction<T>(callback: (tx: BusinessPartnerPortalRawSqlConnection) => Promise<T>): Promise<T>;
}

/**
 * Scheduled entry point of the mailbox ingestion (PRD F1): on every tick it enqueues ONE job per
 * active legal entity whose configuration is complete, and the worker of the queue reads that
 * entity's mailbox. The tick itself reads no mailbox, so it is short.
 *
 * Environment (read once, when the application loads — the same constraint every `@Cron` of the
 * app has, so `.env` must already be exported into the process):
 *   - BPP_MAILBOX_INGESTION_ENABLED: must be "true" for the tick to do anything (default off).
 *   - BPP_MAILBOX_INGESTION_CRON: cron expression of the interval (default every 15 minutes, UTC).
 *
 * Only one replica enqueues per tick: the work runs inside a transaction holding a
 * `pg_try_advisory_xact_lock`, released by Postgres on commit, rollback or a dead connection. An
 * entity whose previous job is still waiting or running is skipped, so a slow mailbox is never
 * read twice at once; the job id carries the tick so a finished or failed job never blocks the
 * next tick.
 */
@Injectable()
export class BusinessPartnerPortalMailboxIngestionScheduler {
  private readonly logger = new Logger(BusinessPartnerPortalMailboxIngestionScheduler.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: BusinessPartnerPortalRawSqlConnection,
    @InjectQueue(BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE) private readonly queue: Queue,
    private readonly getLegalEntitiesService: BusinessPartnerPortalGetLegalEntitiesService,
  ) {}

  @Cron(process.env.BPP_MAILBOX_INGESTION_CRON ?? '*/15 * * * *', {
    name: 'business-partner-portal-mailbox-ingestion',
    timeZone: 'UTC',
  })
  async run(): Promise<void> {
    if (process.env.BPP_MAILBOX_INGESTION_ENABLED !== 'true') {
      this.logger.debug('Mailbox ingestion skipped: BPP_MAILBOX_INGESTION_ENABLED is not "true".');
      return;
    }

    await this.db.transaction(async (tx) => {
      const lockResult = await tx.execute<{ acquired: boolean }>(
        sql`SELECT pg_try_advisory_xact_lock(${MAILBOX_INGESTION_LOCK_ID}) AS acquired`,
      );

      if (!(lockResult.rows[0]?.acquired ?? false)) {
        this.logger.debug('Mailbox ingestion skipped: another instance holds the advisory lock.');
        return;
      }

      await this.enqueueLegalEntities();
    });
  }

  private async enqueueLegalEntities(): Promise<void> {
    const legalEntities = await this.getLegalEntitiesService.main({
      where: {
        and: [{ isActive: { eq: true } }, { isConfigurationComplete: { eq: true } }],
      },
    });
    const running = new Set(
      (await this.queue.getJobs([...JOB_STATES_STILL_RUNNING])).map(
        (job) => (job.data as BusinessPartnerPortalMailboxIngestionJobPayload).legalEntityId,
      ),
    );
    const tick = Math.floor(Date.now() / MINUTE_MS);

    for (const { id } of legalEntities) {
      if (running.has(id)) {
        this.logger.log(
          `Legal entity ${id} still has a mailbox ingestion job in progress; skipped.`,
        );
        continue;
      }

      try {
        await this.queue.add(
          BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_JOB_NAME,
          { legalEntityId: id } satisfies BusinessPartnerPortalMailboxIngestionJobPayload,
          // BullMQ rejects ":" in a custom id, hence "_".
          { jobId: `${id}_${tick}` },
        );
      } catch (error) {
        // One entity that cannot be enqueued must not leave the others without their tick.
        this.logger.error(
          `Mailbox ingestion job of legal entity ${id} could not be enqueued: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }
}
