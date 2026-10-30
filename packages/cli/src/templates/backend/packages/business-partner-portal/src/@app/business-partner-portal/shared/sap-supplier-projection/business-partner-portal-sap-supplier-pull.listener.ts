import {
  BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE,
  type BusinessPartnerPortalSapPullRecord,
  type IBusinessPartnerPortalSapPullQueue,
} from '@bridges/business-partner-portal/sap-pull/index.js';
import { sapPullPendingEvent } from '@bridges/sap-integration/sap-pull-record/index.js';
import { HttpException, Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { BusinessPartnerPortalSapSupplierProjectionService } from './business-partner-portal-sap-supplier-projection.service.js';

/** Business object code of the `sap-pull-source` that extracts `A_BusinessPartner`. */
export const SAP_PULL_BUSINESS_PARTNER_CODE = 'BusinessPartner';

/** The detail of an HTTP exception lives in its response; its `message` is only the status text. */
const describeError = (error: unknown): string => {
  if (error instanceof HttpException) return JSON.stringify(error.getResponse());
  return error instanceof Error ? error.message : String(error);
};

/**
 * Delta pull path of the supplier projection. The pull worker of `sap-integration` rings the
 * doorbell when it stored rows of the `BusinessPartner` object; this listener reads the pending and
 * retryable rows through the queue port, projects each payload and marks the row.
 *
 * One failing row never stops the others. The same key can appear in several rows (the overlap
 * window of the pull), the projection is idempotent. Passes never overlap: a doorbell that rings
 * during a pass schedules one more pass after it, so two passes cannot project the same
 * business partner at once.
 */
@Injectable()
export class BusinessPartnerPortalSapSupplierPullListener {
  private readonly logger = new Logger(BusinessPartnerPortalSapSupplierPullListener.name);
  private running = false;
  private rerun = false;

  constructor(
    @Inject(BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE)
    private readonly queue: IBusinessPartnerPortalSapPullQueue,
    private readonly projection: BusinessPartnerPortalSapSupplierProjectionService,
  ) {}

  @OnEvent(sapPullPendingEvent(SAP_PULL_BUSINESS_PARTNER_CODE))
  async main(): Promise<void> {
    if (this.running) {
      this.rerun = true;
      return;
    }

    this.running = true;
    try {
      do {
        this.rerun = false;
        await this.processPass();
      } while (this.rerun);
    } finally {
      this.running = false;
    }
  }

  private async processPass(): Promise<void> {
    let records: BusinessPartnerPortalSapPullRecord[];
    try {
      records = await this.queue.findProcessable(SAP_PULL_BUSINESS_PARTNER_CODE);
    } catch (error) {
      this.logger.error(
        `Could not read the pending ${SAP_PULL_BUSINESS_PARTNER_CODE} rows: ${describeError(error)}`,
      );
      return;
    }

    for (const record of records) {
      try {
        await this.projectRecord(record);
      } catch (error) {
        this.logger.error(
          `Row ${record.id} of business partner ${record.sapKey} could not be marked: ${describeError(error)}`,
        );
      }
    }
  }

  private async projectRecord(record: BusinessPartnerPortalSapPullRecord): Promise<void> {
    try {
      await this.projection.project(record.payload);
    } catch (error) {
      const message = describeError(error);
      this.logger.error(`Business partner ${record.sapKey} was not projected: ${message}`);
      await this.queue.markFailed(record, message);
      return;
    }

    await this.queue.markProcessed(record);
  }
}
