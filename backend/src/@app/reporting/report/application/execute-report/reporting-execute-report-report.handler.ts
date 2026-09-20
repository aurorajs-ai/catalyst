/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source cliter/reporting/report.aurora.yaml
 *
 * ExecuteReport — protocol-flow composite handler.
 *
 * Pipeline:
 *   1. Guard: currentAccount must be present (UnauthorizedException otherwise).
 *   2. Delegate to ExecuteReportService (Phase-1 engine — full pipeline:
 *      cube resolve → selection validate → cardinality check → tenant scope → mode dispatch).
 *   3. Dispatch UpdateReportExecutionCacheHandler fire-and-forget (non-blocking).
 *   4. Return result immediately.
 *
 * HR-ACL-001 COMPLY: account from currentAccount, never from payload.
 * HR-FLOWS-001 COMPLY: single composite handler, no duplicated dispatch across transports.
 */
import type { ExecuteReportParams, ReportResult, ReportSelection } from '@aurora/modules/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';

import type {
  ReportingUpdateReportExecutionCacheHandler,
  UpdateExecutionCacheInput,
} from '../update-execution-cache/reporting-update-report-execution-cache.handler.js';

export interface ExecuteReportInput {
  /** Matches a registered ReportCube key (e.g. "reporting.pilot"). */
  definitionKey: string;
  /** The cube instance — which dimensions, measures, filters, sort. */
  selection: ReportSelection;
  /** Optional extra params forwarded to the engine. */
  params?: Record<string, unknown>;
  pagination?: ExecuteReportParams['pagination'];
  sort?: ExecuteReportParams['sort'];
  filters?: ExecuteReportParams['filters'];
}

@Injectable()
export class ReportingExecuteReportReportHandler {
  constructor(
    @Inject('EXECUTE_REPORT_SERVICE')
    private readonly executeReportService: {
      executeReport(
        key: string,
        selection: ReportSelection,
        account: { dTenants: string[]; permissions: string[] },
        params: ExecuteReportParams,
      ): Promise<ReportResult>;
    },
    @Inject('UPDATE_REPORT_EXECUTION_CACHE_HANDLER')
    private readonly updateCacheHandler: Pick<ReportingUpdateReportExecutionCacheHandler, 'main'>,
  ) {}

  async main(
    payload: ExecuteReportInput,
    _constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<ReportResult> {
    const account = handlerMeta?.currentAccount;

    if (!account) {
      throw new UnauthorizedException(
        '[ExecuteReport] Authenticated account is required. Ensure the endpoint carries @Auth().',
      );
    }

    const result = await this.executeReportService.executeReport(
      payload.definitionKey,
      payload.selection,
      {
        dTenants: account.dTenants ?? [],
        permissions: account.dPermissions?.all ?? [],
      },
      {
        params: payload.params,
        pagination: payload.pagination,
        sort: payload.sort,
        filters: payload.filters,
      },
    );

    // Fire-and-forget cache update — must NOT block the response
    const rowCount = 'tooLarge' in result ? 0 : result.rows.length;
    const cacheInput: UpdateExecutionCacheInput = {
      definitionKey: payload.definitionKey,
      rowCount,
    };
    // Intentionally not awaited — fire-and-forget; the handler logs internally on error
    void Promise.resolve(this.updateCacheHandler.main(cacheInput, handlerMeta)).catch(() => {
      // Swallowed — never propagate cache errors to the caller
    });

    return result;
  }
}
