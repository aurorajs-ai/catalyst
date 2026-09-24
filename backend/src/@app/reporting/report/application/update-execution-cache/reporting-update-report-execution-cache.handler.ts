/**
 * UpdateReportExecutionCache — fire-and-forget background write.
 *
 * Called after a successful executeReport. Updates lastRunAt and lastRowCount
 * on the report row IDENTIFIED BY ID. MUST NOT be awaited in the call path — it
 * runs in background (fire-and-forget) so it never blocks the response.
 *
 * Per spec: "These two fields MUST NOT block the response."
 *
 * Design D2: the caller (ReportingExecuteReportReportHandler) already resolved
 * and visibility-checked the row before dispatching this update, so it updates
 * BY ID directly — no `definitionKey` + tenant lookup. The old definitionKey-based
 * find was itself a bug: `definitionKey` is user-settable and NOT unique, so two
 * rows sharing a key (e.g. from different tenants) could receive EACH OTHER's
 * cache update. Resolving by id removes that ambiguity entirely.
 */
import { ReportingUpdateReportByIdService } from '@app/reporting/report/application/update/reporting-update-report-by-id.service.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';

export interface UpdateExecutionCacheInput {
  /** The id of the report row to update (already resolved + visibility-checked). */
  reportId: string;
  /** Number of rows returned by the last successful execution. */
  rowCount: number;
}

@Injectable()
export class ReportingUpdateReportExecutionCacheHandler {
  private readonly logger = new Logger(ReportingUpdateReportExecutionCacheHandler.name);

  constructor(
    @Inject('REPORTING_UPDATE_REPORT_BY_ID_SERVICE')
    private readonly updateService: Pick<ReportingUpdateReportByIdService, 'main'>,
  ) {}

  async main(input: UpdateExecutionCacheInput, handlerMeta?: HandlerMeta): Promise<void> {
    try {
      await this.updateService.main(
        {
          id: input.reportId,
          lastRunAt: new Date().toISOString(),
          lastRowCount: input.rowCount,
        },
        { where: { id: { eq: input.reportId } } },
        handlerMeta,
      );
    } catch (err) {
      // Fire-and-forget — log and swallow; must not propagate to caller
      this.logger.error(
        `[ExecutionCache] Failed to update execution cache for report "${input.reportId}": ${(err as Error).message}`,
      );
    }
  }
}
