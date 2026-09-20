import { Injectable, InternalServerErrorException } from '@nestjs/common';

import type {
  ColumnFilter,
  CubeDimension,
  CubeMeasure,
  ExecuteReportResult,
  PaginationInput,
  ReportCube,
  ReportSelection,
  SortingState,
} from '../report-cube.types.js';
import type { ReportQueryBuilder } from '../report-query.builder.js';

/** Options for a single ServerMode execution. */
export interface ServerModeExecuteOptions {
  pagination?: PaginationInput;
  sort?: SortingState[];
  filters?: ColumnFilter[];
  /** Extra bind parameters (e.g. tenant binds) merged with the builder's. */
  binds?: Record<string, unknown>;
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
 * Performs two queries per execution (spec: D5):
 * 1. COUNT query over the GROUP BY subquery → derives `meta.total` (group count, not row count).
 * 2. Paginated data query with `LIMIT`/`OFFSET` + stable `ORDER BY` with deterministic tie-breaker.
 *
 * Filter routing (spec: D5):
 * - Dimension filter (`id` is a dimension key) → `extraWhere` (WHERE clause, before grouping).
 * - Measure filter (`id` is a measure key)     → `extraHaving` (HAVING clause, after grouping).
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
    const { extraWhere, extraHaving, filterBinds } = this.routeFilters(
      cube,
      selection,
      options.filters ?? [],
    );
    const orderBy = this.buildOrderBy(cube, selection, options.sort ?? []);

    const mergedBinds = { ...options.binds, ...filterBinds };

    // Query 1: COUNT of groups (not source rows).
    const countResult = await builder.buildAndExecute(cube, selection, tenantPredicates, {
      binds: mergedBinds,
      extraWhere,
      extraHaving,
      countOnly: true,
    });

    const total = this.extractGroupCount(countResult.rows);

    // Query 2: Paginated data.
    const offset = (page - 1) * pageSize;
    const dataResult = await builder.buildAndExecute(cube, selection, tenantPredicates, {
      binds: mergedBinds,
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

  private resolvePagination(pagination?: PaginationInput): { page: number; pageSize: number } {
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
  // Filter routing: dimension → WHERE; measure → HAVING
  // ---------------------------------------------------------------------------

  private routeFilters(
    cube: ReportCube,
    selection: ReportSelection,
    filters: ColumnFilter[],
  ): { extraWhere: string[]; extraHaving: string[]; filterBinds: Record<string, unknown> } {
    const dimensionKeys = new Set(selection.dimensions);
    const measureKeys = new Set(selection.measures);
    const dimsByKey = new Map<string, CubeDimension>(cube.dimensions.map((d) => [d.key, d]));
    const measuresByKey = new Map<string, CubeMeasure>(cube.measures.map((m) => [m.key, m]));

    const extraWhere: string[] = [];
    const extraHaving: string[] = [];
    const filterBinds: Record<string, unknown> = {};

    for (const filter of filters) {
      // Sanitize the id into a word-safe bind key — Sequelize $name binds match /\$(\w+)/.
      const bindKey = `filter_${filter.id.replace(/[^a-zA-Z0-9]/g, '_')}`;
      filterBinds[bindKey] = filter.value;

      if (dimensionKeys.has(filter.id)) {
        const dim = dimsByKey.get(filter.id);
        if (dim) {
          // BIND syntax ($name), executed with { bind } — NOT replacements (:name).
          extraWhere.push(`${dim.expression} = $${bindKey}`);
        }
      } else if (measureKeys.has(filter.id)) {
        const measure = measuresByKey.get(filter.id);
        if (measure) {
          extraHaving.push(`${measure.aggregateFunction}(${measure.expression}) >= $${bindKey}`);
        }
      }
      // Unknown filter fields skipped — whitelist validator catches them upstream.
    }

    return { extraWhere, extraHaving, filterBinds };
  }

  // ---------------------------------------------------------------------------
  // ORDER BY with deterministic tie-breaker (spec: stable sort)
  // ---------------------------------------------------------------------------

  /**
   * Builds an ORDER BY clause from the requested SortingState plus a deterministic
   * tie-breaking secondary column. The tie-breaker is the first selected dimension
   * expression (already in GROUP BY, therefore valid in ORDER BY).
   */
  private buildOrderBy(cube: ReportCube, selection: ReportSelection, sort: SortingState[]): string {
    const dimsByKey = new Map<string, CubeDimension>(cube.dimensions.map((d) => [d.key, d]));
    const measuresByKey = new Map<string, CubeMeasure>(cube.measures.map((m) => [m.key, m]));

    const primaryParts = sort
      .map((s) => {
        const dim = dimsByKey.get(s.id);
        const measure = measuresByKey.get(s.id);

        if (dim) {
          return `${dim.expression} ${s.desc ? 'DESC' : 'ASC'}`;
        }

        if (measure) {
          return `${measure.aggregateFunction}(${measure.expression}) ${s.desc ? 'DESC' : 'ASC'}`;
        }

        return null;
      })
      .filter((p): p is string => p !== null);

    // Deterministic tie-breaker: first dimension in the selection.
    const tieBreakerKey = selection.dimensions[0] ?? cube.dimensions[0]?.key;
    const tieBreakerDim = tieBreakerKey ? dimsByKey.get(tieBreakerKey) : undefined;
    const tieBreakerExpr = tieBreakerDim?.expression ?? '1';

    const primaryKeys = new Set(sort.map((s) => s.id));
    const needsTieBreaker = tieBreakerKey && !primaryKeys.has(tieBreakerKey);

    const allParts = [...primaryParts];

    if (needsTieBreaker) {
      allParts.push(`${tieBreakerExpr} ASC`);
    } else if (allParts.length === 0) {
      // No sort at all: use the first dimension for determinism.
      allParts.push(`${tieBreakerExpr} ASC`);
    }

    return allParts.join(', ');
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
