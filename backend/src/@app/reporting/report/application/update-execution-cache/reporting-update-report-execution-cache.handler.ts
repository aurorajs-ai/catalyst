/**
 * UpdateReportExecutionCache — fire-and-forget background write.
 *
 * Called after a successful executeReport. Updates lastRunAt and lastRowCount
 * on the report row. MUST NOT be awaited in the call path — it runs in
 * background (fire-and-forget) so it never blocks the response.
 *
 * Per spec: "These two fields MUST NOT block the response."
 */
import {
  ReportingFindReportService,
  ReportingUpdateReportByIdService,
} from '@app/reporting/report';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';

export interface UpdateExecutionCacheInput {
  /** The definitionKey of the report row to update. */
  definitionKey: string;
  /** Number of rows returned by the last successful execution. */
  rowCount: number;
}

@Injectable()
export class ReportingUpdateReportExecutionCacheHandler {
  private readonly logger = new Logger(ReportingUpdateReportExecutionCacheHandler.name);

  constructor(
    @Inject('REPORTING_UPDATE_REPORT_BY_ID_SERVICE')
    private readonly updateService: Pick<ReportingUpdateReportByIdService, 'main'>,
    @Inject('REPORTING_FIND_REPORT_SERVICE')
    private readonly findReportService: Pick<ReportingFindReportService, 'main'>,
  ) {}

  async main(
    input: UpdateExecutionCacheInput,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<void> {
    try {
      // Find the report by definitionKey to get its id
      const report = await this.findReportService.main(
        { where: { definitionKey: input.definitionKey } } as QueryStatement,
        undefined,
        handlerMeta,
      );

      if (!report?.id) {
        this.logger.warn(
          `[ExecutionCache] Report with definitionKey="${input.definitionKey}" not found — skipping cache update.`,
        );
        return;
      }

      await this.updateService.main(
        {
          id: report.id,
          lastRunAt: new Date().toISOString(),
          lastRowCount: input.rowCount,
        } as any,
        { where: { id: report.id } } as any,
        handlerMeta,
      );
    } catch (err) {
      // Fire-and-forget — log and swallow; must not propagate to caller
      this.logger.error(
        `[ExecutionCache] Failed to update execution cache for "${input.definitionKey}": ${(err as Error).message}`,
      );
    }
  }
}
