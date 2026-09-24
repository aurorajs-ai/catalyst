import { Injectable } from '@nestjs/common';

import type {
  ExecuteReportResult,
  ReportCube,
  ReportPagination,
  ReportSelection,
  TooLargeResult,
} from '../report-cube.types.js';
import type { ReportQueryBuilder } from '../report-query.builder.js';

/** Options for a single ClientMode execution. */
export interface ClientModeExecuteOptions {
  /**
   * Pagination is accepted but IGNORED in client mode.
   * Present only to keep the execute signature symmetric with ServerMode.
   */
  pagination?: ReportPagination;
  /** Extra bind parameters (tenant binds + compiled filter binds). */
  binds?: Record<string, unknown>;
  /** Compiled dimension / declared-filter predicates (design D6). */
  extraWhere?: string[];
  /** Compiled measure-filter predicates (design D6). */
  extraHaving?: string[];
  /** Compiled ORDER BY clause (design D6) — same expression used in SELECT. */
  orderBy?: string;
}

/** Configuration for `ClientMode` — injectable / testable. */
export interface ClientModeConfig {
  /**
   * Hard row cap. Queries returning more than this many rows get the `tooLarge`
   * sentinel instead of data. Env: `REPORT_CLIENT_ROW_CAP`, default 50,000.
   * (BR-REPORT: cap-enforcement)
   */
  cap: number;
}

/**
 * Executes a report cube in **client mode**.
 *
 * Single SQL pass with `LIMIT cap+1` for overflow detection:
 * - If rows ≤ cap → return full result (dimensions first, then measures).
 * - If rows > cap → return `{ tooLarge: true, columns: [], rows: [], meta: { total: null } }`.
 *   No partial data is ever returned (BR-REPORT: cap-enforcement).
 *
 * Pagination input is silently ignored (spec: "pagination params are ignored in client mode").
 * The compiled `extraWhere`/`extraHaving`/`orderBy` (design D6 — ONE compilation path
 * shared with ServerMode) are forwarded verbatim to the builder, so filters and the
 * effective sort apply in client mode exactly as they do in server mode; the row cap
 * is evaluated on the FILTERED result.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
@Injectable()
export class ClientMode {
  readonly cap: number;

  constructor(config?: Partial<ClientModeConfig>) {
    // Default 50,000 rows; overridable via env or test injection.
    this.cap = config?.cap ?? parseInt(process.env['REPORT_CLIENT_ROW_CAP'] ?? '50000', 10);
  }

  async execute(
    cube: ReportCube,
    selection: ReportSelection,
    tenantPredicates: string[],
    builder: ReportQueryBuilder,
    options: ClientModeExecuteOptions = {},
  ): Promise<ExecuteReportResult | TooLargeResult> {
    // Request cap+1 rows so we can detect overflow without fetching all data.
    const overflowLimit = this.cap + 1;

    const builderResult = await builder.buildAndExecute(cube, selection, tenantPredicates, {
      binds: options.binds,
      limit: overflowLimit,
      extraWhere: options.extraWhere,
      extraHaving: options.extraHaving,
      orderBy: options.orderBy,
      // Pagination is intentionally NOT forwarded — client mode ignores it.
    });

    if (builderResult.rows.length > this.cap) {
      return this.tooLargeSentinel();
    }

    return {
      columns: builderResult.columns,
      rows: builderResult.rows,
      meta: {
        total: null,
        mode: 'client',
      },
    };
  }

  private tooLargeSentinel(): TooLargeResult {
    return {
      tooLarge: true,
      columns: [],
      rows: [],
      meta: { total: null },
    };
  }
}
