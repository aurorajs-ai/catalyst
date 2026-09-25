import { Injectable, InternalServerErrorException } from '@nestjs/common';

import type {
  ExecuteReportResult,
  ReportCube,
  ReportPagination,
  ReportSelection,
} from '../report-cube.types.js';
import type { ReportQueryBuilder } from '../report-query.builder.js';

/** Options for a single ServerMode execution. */
export interface ServerModeExecuteOptions {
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

/** Default page size when none is specified. */
const DEFAULT_PAGE_SIZE = 25;

/** Default starting page. */
const DEFAULT_PAGE = 1;

/** Minimum starting page — clamps hostile/malformed `page` values (0, negative). */
const MIN_PAGE = 1;

/** Minimum page size — a `pageSize` of 0 would emit `LIMIT 0` (always-empty page). */
const MIN_PAGE_SIZE = 1;

/**
 * Maximum allowed page size. `pagination` is client wire input — without a cap, a
 * client can request an unbounded page (memory pressure on the app server, and a
 * effectively-unpaginated query against the DB — a DoS vector). 1000 rows is a
 * generous ceiling for any UI-driven table while still bounding worst-case memory.
 */
const MAX_PAGE_SIZE = 1000;

/**
 * Executes a report cube in **server mode**.
 *
 * Performs two queries per execution (spec: D5): a `COUNT` query over the GROUP BY
 * subquery (`meta.total` = group count) and a paginated data query with
 * `LIMIT`/`OFFSET` + the compiled `ORDER BY`.
 *
 * Filter/sort compilation is NOT this class's job (design D6 — ONE compilation
 * path shared with ClientMode): `ExecuteReportService` compiles the effective
 * filters (`compileReportFilters`) and sort (`builder.buildOrderBy`) once and
 * passes the result as `extraWhere`/`extraHaving`/`orderBy`; both queries here
 * receive the SAME compiled predicates and binds.
 *
 * The hard row cap does NOT apply in server mode.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
@Injectable()
export class ServerMode {
  async execute(
    cube: ReportCube,
    selection: ReportSelection,
    tenantPredicates: string[],
    builder: ReportQueryBuilder,
    options: ServerModeExecuteOptions = {},
  ): Promise<ExecuteReportResult> {
    const { page, pageSize } = this.resolvePagination(options.pagination);
    const extraWhere = options.extraWhere ?? [];
    const extraHaving = options.extraHaving ?? [];
    const orderBy = options.orderBy ?? '';
    const binds = options.binds ?? {};

    // Query 1: COUNT of groups (not source rows). Same predicates/binds as query 2.
    const countResult = await builder.buildAndExecute(cube, selection, tenantPredicates, {
      binds,
      extraWhere,
      extraHaving,
      countOnly: true,
    });

    const total = this.extractGroupCount(countResult.rows);

    // Query 2: Paginated data.
    const offset = (page - 1) * pageSize;
    const dataResult = await builder.buildAndExecute(cube, selection, tenantPredicates, {
      binds,
      extraWhere,
      extraHaving,
      orderBy,
      limit: pageSize,
      offset,
    });

    return {
      columns: dataResult.columns,
      rows: dataResult.rows,
      meta: {
        total,
        mode: 'server',
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Pagination resolution
  // ---------------------------------------------------------------------------

  private resolvePagination(pagination?: ReportPagination): { page: number; pageSize: number } {
    const rawPage = pagination?.page ?? DEFAULT_PAGE;
    const rawPageSize = pagination?.pageSize ?? DEFAULT_PAGE_SIZE;

    // Clamp: page:0 or negative must never produce a negative OFFSET (Postgres 500).
    const page = Math.max(MIN_PAGE, rawPage);
    // Clamp: pageSize:0 must never produce LIMIT 0; oversized pageSize must never
    // produce an unbounded query (memory/DoS — see MAX_PAGE_SIZE comment above).
    const pageSize = Math.min(Math.max(MIN_PAGE_SIZE, rawPageSize), MAX_PAGE_SIZE);

    return { page, pageSize };
  }

  // ---------------------------------------------------------------------------
  // COUNT extraction
  // ---------------------------------------------------------------------------

  /**
   * Extracts the integer group count from the countOnly builder result.
   *
   * The builder returns rows: [[countValue]] where countValue is the string '42'
   * (PostgreSQL returns numeric aggregates as strings over the wire).
   * An empty result (no groups at all) legitimately returns 0.
   *
   * A NaN result is NOT legitimate: it means the builder did not return a
   * parseable count value — likely a regression in the countOnly code path.
   * We throw loudly rather than silently returning 0, which would mask the bug
   * and cause pagination to render 0 total rows while the data page has content.
   *
   * @throws {InternalServerErrorException} when the count value cannot be parsed as integer.
   */
  private extractGroupCount(rows: unknown[][]): number {
    const firstRow = rows[0];

    // No rows at all: zero groups is a valid (empty result) state.
    if (!firstRow) return 0;

    const rawValue = firstRow[0];
    // `rawValue` is `unknown` — only a string or number stringifies to something parseInt can
    // read; anything else (an object, for instance) goes straight to NaN below instead of
    // silently stringifying to "[object Object]" and possibly parsing to a wrong count.
    const rawValueAsString =
      typeof rawValue === 'string' || typeof rawValue === 'number' ? String(rawValue) : undefined;
    const parsed = rawValueAsString === undefined ? NaN : parseInt(rawValueAsString, 10);

    if (isNaN(parsed)) {
      throw new InternalServerErrorException(
        `[ServerMode] extractGroupCount: could not parse count value from countOnly query. ` +
          `Received: ${JSON.stringify(rawValue)}. ` +
          `This is a bug in the countOnly code path — the builder must return rows: [[<integer>]].`,
      );
    }

    return parsed;
  }
}
