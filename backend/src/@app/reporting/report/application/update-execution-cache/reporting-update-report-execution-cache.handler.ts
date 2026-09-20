/**
 * UpdateReportExecutionCache — fire-and-forget background write.
 *
 * Called after a successful executeReport. Updates lastRunAt and lastRowCount
 * on the report row. MUST NOT be awaited in the call path — it runs in
 * background (fire-and-forget) so it never blocks the response.
 *
 * Per spec: "These two fields MUST NOT block the response."
 *
 * Tenant scoping (BR-REPORT): `definitionKey` is user-settable and NOT unique —
 * two different tenants can register reports with the same key. The find below
 * MUST scope by the current account's tenants so it can NEVER match a report
 * row outside the account's tenants. Mirrors the visibility rule used by
 * GetReportingCatalog: tenantId IS NULL (global) OR tenantId IN account.dTenants.
 * If currentAccount is absent, the update is skipped (fire-and-forget — log only).
 */
import { ReportingFindReportService } from '@app/reporting/report/application/find/reporting-find-report.service.js';
import { ReportingUpdateReportByIdService } from '@app/reporting/report/application/update/reporting-update-report-by-id.service.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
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
    // No authenticated account — nothing to scope the query with. Skip rather
    // than fall back to an unscoped find (fire-and-forget: log + return, never throw).
    if (!handlerMeta?.currentAccount) {
      this.logger.warn(
        `[ExecutionCache] No currentAccount in handlerMeta — skipping cache update for ` +
          `definitionKey="${input.definitionKey}" (cannot scope the lookup safely).`,
      );
      return;
    }

    try {
      const dTenants: string[] = handlerMeta.currentAccount.dTenants ?? [];

      // Tenant scope: definitionKey is user-settable and NOT unique — two tenants
      // can register a report with the same key. The predicate below can NEVER
      // match a report row outside this account's tenants (global rows with
      // tenantId = null remain visible, mirroring GetReportingCatalog's rule).
      const report = await this.findReportService.main(
        {
          where: {
            and: [
              { definitionKey: { eq: input.definitionKey } },
              {
                or: [{ tenantId: { isNull: true } }, { tenantId: { in: dTenants } }],
              },
            ],
          },
        },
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
        },
        { where: { id: { eq: report.id } } },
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
