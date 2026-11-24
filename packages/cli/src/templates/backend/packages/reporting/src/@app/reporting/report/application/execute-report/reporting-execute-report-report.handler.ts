/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source blueprint/reporting/report.module.yaml
 *
 * ExecuteReport — protocol-flow composite handler.
 *
 * Execution BY REPORT INSTANCE (design D2): the input carries `reportId` plus
 * runtime-only `filters`/`sort`/`pagination`. Pipeline:
 *   1. Guard: currentAccount must be present (UnauthorizedException otherwise).
 *   2. Load the stored report row by id. Missing → NotFoundException.
 *   3. Apply the SAME row-visibility rule the catalog enforces
 *      (`reportingIsReportVisible`) — an invisible row gets the SAME
 *      NotFoundException as a missing one, so execution never reveals the
 *      existence of a report outside the caller's catalog.
 *   4. Delegate to ExecuteReportService with the row's stored `definitionKey` +
 *      `selection`, merged with the runtime params by the engine itself.
 *   5. Dispatch UpdateReportExecutionCacheHandler fire-and-forget (non-blocking),
 *      keyed by the report's OWN id (never `definitionKey` — see the cache
 *      handler's header: multiple accounts across different tenants can share the
 *      same `definitionKey`, so keying by it would let one tenant's cache write
 *      overwrite another's, a cross-tenant IDOR).
 *   6. Return the result immediately.
 *
 * HR-ACL-001 COMPLY: account from currentAccount, never from payload.
 * HR-FLOWS-001 COMPLY: single composite handler, no duplicated dispatch across transports.
 */
import { ReportingReport } from '@api/graphql.js';
import { reportingIsReportVisible } from '@app/reporting/report/shared/index.js';
import type { ExecuteReportParams, ReportResult, ReportSelection } from '@aurora/modules/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';

import type { ReportingFindReportByIdService } from '../find/reporting-find-report-by-id.service.js';
import type {
  ReportingUpdateReportExecutionCacheHandler,
  UpdateExecutionCacheInput,
} from '../update-execution-cache/reporting-update-report-execution-cache.handler.js';

/** Same message for "not found" and "not visible" — no existence oracle. */
const REPORT_NOT_FOUND_MESSAGE =
  '[ExecuteReport] Report not found. It does not exist, or the account cannot execute it.';

export interface ExecuteReportInput {
  /** The id of a stored ReportingReport row. */
  reportId: string;
  /** Runtime filter overrides — see ReportFilter in @aurora/modules/report-engine. */
  filters?: ExecuteReportParams['filters'];
  /** Runtime sort override. */
  sort?: ExecuteReportParams['sort'];
  /** Runtime pagination (server mode). */
  pagination?: ExecuteReportParams['pagination'];
}

@Injectable()
export class ReportingExecuteReportReportHandler {
  constructor(
    @Inject('EXECUTE_REPORT_SERVICE')
    private readonly executeReportService: {
      executeReport(
        key: string,
        selection: unknown,
        account: { dTenants: string[]; permissions: string[] },
        params: ExecuteReportParams,
      ): Promise<ReportResult>;
    },
    @Inject('UPDATE_REPORT_EXECUTION_CACHE_HANDLER')
    private readonly updateCacheHandler: Pick<ReportingUpdateReportExecutionCacheHandler, 'main'>,
    @Inject('REPORTING_FIND_REPORT_BY_ID_SERVICE')
    private readonly findReportByIdService: Pick<ReportingFindReportByIdService, 'main'>,
  ) {}

  async main(
    payload: ExecuteReportInput,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<ReportResult> {
    const account = handlerMeta?.currentAccount;

    if (!account) {
      throw new UnauthorizedException(
        '[ExecuteReport] Authenticated account is required. Ensure the endpoint carries @Auth().',
      );
    }

    const report: ReportingReport = await this.findReportByIdService.main(
      payload.reportId,
      undefined,
      handlerMeta,
    );

    if (!report) {
      throw new NotFoundException(REPORT_NOT_FOUND_MESSAGE);
    }

    const dTenants: string[] = account.dTenants ?? [];

    if (!reportingIsReportVisible(report, { id: account.id, dTenants })) {
      // Same message + type as "missing" — execution must not reveal that a
      // report outside the caller's catalog exists (spec: no existence oracle).
      throw new NotFoundException(REPORT_NOT_FOUND_MESSAGE);
    }

    // HR-ACL-001 case 2: `report` is the canonical ReportingReport (@api/graphql) —
    // consumed directly, no double-cast. `selection` is the one JSON field, narrowed
    // LOCALLY here (not via a duplicated local interface).
    const result = await this.executeReportService.executeReport(
      report.definitionKey,
      report.selection as ReportSelection,
      {
        dTenants,
        permissions: account.dPermissions?.all ?? [],
      },
      {
        filters: payload.filters,
        sort: payload.sort,
        pagination: payload.pagination,
      },
    );

    // Fire-and-forget cache update — must NOT block the response. Keyed by the
    // report's OWN id (the row is already resolved) — never by definitionKey.
    // Design D2 step 5: a SHARED row (tenantId null, e.g. every system report) is
    // executed by accounts of DIFFERENT tenants — writing its lastRunAt/lastRowCount
    // would show tenant A's usage to tenant B in the catalog. Skip the dispatch
    // entirely for a shared row; a tenant-scoped row is unaffected.
    if (report.tenantId != null) {
      const rowCount = 'tooLarge' in result ? 0 : result.rows.length;
      const cacheInput: UpdateExecutionCacheInput = {
        reportId: report.id,
        rowCount,
      };
      // Intentionally not awaited — fire-and-forget; the cache handler logs internally on error
      void Promise.resolve(this.updateCacheHandler.main(cacheInput, handlerMeta)).catch(() => {
        // Swallowed — never propagate cache errors to the caller
      });
    }

    return result;
  }
}
