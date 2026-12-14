import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
// Leaf paths, like the other invoice services the flow reaches: a barrel import would close the
// require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalGetPurchaseInvoiceHeadersService } from '@app/business-partner-portal/purchase-invoice-header/application/get/business-partner-portal-get-purchase-invoice-headers.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE as STATE,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { DRIZZLE_CONNECTION, HandlerMeta, WithSystemContext } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import {
  IToolsKeyValueConfig,
  TOOLS_KEY_VALUE_CONFIG,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { sql } from 'drizzle-orm';
import type { BusinessPartnerPortalRawSqlConnection } from '../mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingProducerService } from './business-partner-portal-purchase-invoice-processing-producer.service.js';

/**
 * PostgreSQL advisory lock ID reserved exclusively for this scheduler (the others in the app: see
 * the mailbox ingestion scheduler).
 */
const TIMEOUT_SWEEP_LOCK_ID = 745203918;

const DEFAULT_TIMEOUT_MINUTES = 60;
const MINUTE_MS = 60_000;

/** The states whose invoices only the flow writes: one stuck there is a failure to show. */
const SYSTEM_STATES = [STATE.RECEIVED, STATE.EXTENDING, STATE.PROCESSING] as const;

/**
 * The hourly sweep of stuck invoices. It does not depend on Redis, a probable cause of a stuck
 * invoice, and acts under a PostgreSQL advisory lock so only one instance runs per pass:
 *
 * - an invoice in `RECEIVED`, `EXTENDING` or `PROCESSING` whose last write is older than the timeout
 *   moves to `ERROR` leaving `TIMEOUT` as its only issue, after the state mover re-reads its row under `FOR UPDATE` and
 *   finds it still in that state;
 * - an invoice waiting in `EXTRACTED` for longer than the timeout gets its processing job enqueued
 *   again (the job is lost, or never ran).
 *
 * It never watches `SENT` nor any other state. The age is `now - updatedAt`: in those states only the
 * flow writes the row, and every write stamps `updatedAt`. The timeout is the key
 * `businessPartnerPortal.processing.timeoutMinutes`, read on every pass (60 when it has no value).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-055
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceTimeoutScheduler {
  private readonly logger = new Logger(BusinessPartnerPortalPurchaseInvoiceTimeoutScheduler.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: BusinessPartnerPortalRawSqlConnection,
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly getInvoicesService: BusinessPartnerPortalGetPurchaseInvoiceHeadersService,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly processingProducer: BusinessPartnerPortalPurchaseInvoiceProcessingProducerService,
  ) {}

  @Cron('0 * * * *', {
    name: 'business-partner-portal-purchase-invoice-timeout',
    timeZone: 'UTC',
  })
  @WithSystemContext('business-partner-portal.purchase-invoice-timeout')
  async run(): Promise<void> {
    await this.db.transaction(async (tx) => {
      const lockResult = await tx.execute<{ acquired: boolean }>(
        sql`SELECT pg_try_advisory_xact_lock(${TIMEOUT_SWEEP_LOCK_ID}) AS acquired`,
      );

      if (!(lockResult.rows[0]?.acquired ?? false)) {
        this.logger.debug('Timeout sweep skipped: another instance holds the advisory lock.');
        return;
      }

      await this.sweep(tx);
    });
  }

  private async sweep(tx: BusinessPartnerPortalRawSqlConnection): Promise<void> {
    const configured = await this.keyValueConfig.getKeyValue(
      BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_PROCESSING_TIMEOUT_MINUTES,
    );
    const timeoutMinutes = typeof configured === 'number' ? configured : DEFAULT_TIMEOUT_MINUTES;
    const olderThan = new Date(Date.now() - timeoutMinutes * MINUTE_MS).toISOString();
    // The reads run on the lock's transaction: on the base connection they would take a second
    // pooled connection while this transaction holds the first, and an exhausted pool deadlocks.
    const handlerMeta: HandlerMeta = { repositoryOptions: { transaction: tx } };

    const [systemStates, extracted] = await Promise.all([
      Promise.all(SYSTEM_STATES.map((code) => this.findState(code))),
      this.findState(STATE.EXTRACTED),
    ]);

    const stuck = await this.getInvoicesService.main(
      {
        where: {
          and: [
            { stateId: { in: systemStates.map(({ id }) => id) } },
            { updatedAt: { lt: olderThan } },
          ],
        },
      },
      undefined,
      handlerMeta,
    );
    const waiting = await this.getInvoicesService.main(
      {
        where: {
          and: [{ stateId: { eq: extracted.id } }, { updatedAt: { lt: olderThan } }],
        },
      },
      undefined,
      handlerMeta,
    );

    for (const { id, stateId } of stuck) {
      const from = systemStates.find((state) => state.id === stateId)!;

      try {
        await this.stateMover.moveToIfIn(id, from.code, STATE.ERROR, {
          invoiceChanges: { issues: [ISSUE.TIMEOUT] },
        });
      } catch (error) {
        this.logger.error(
          `Purchase invoice ${id} stuck in ${from.code} could not be moved to ${STATE.ERROR}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    for (const { id } of waiting) {
      await this.processingProducer.enqueue(id);
    }
  }

  private async findState(code: string) {
    const state = await this.stateReader.findStateByCode(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
      code,
    );

    if (!state) {
      throw new Error(
        `State "${code}" is not configured for purchase invoices: the sweep cannot run`,
      );
    }

    return state;
  }
}
