import { Inject, Injectable } from '@nestjs/common';
import type { Pool } from 'pg';

import type { ColumnMeta, ReportCube, ReportSelection, ReportSort } from './report-cube.types.js';
import { REPORT_DB_POOL } from './report-db-pool.token.js';

/**
 * Renders the SQL expression for a measure — the ONLY place that compiles a
 * measure (D7 in design.md), used in SELECT, HAVING and ORDER BY alike:
 *   - `aggregate` → `FN(expression)`
 *   - `ratio`     → `(numerator)::numeric / NULLIF((denominator)::numeric, 0)`
 *     (the `::numeric` casts are load-bearing: `COUNT` returns `bigint`, and
 *     `bigint / bigint` is integer division in Postgres.)
 *
 * A ratio's numerator/denominator are resolved recursively — registration
 * already guarantees they reference existing `aggregate` measures (no nested
 * ratios), so this never recurses more than one level deep in practice.
 *
 * @throws {Error} naming the cube and the key when no measure matches.
 */
export function compileMeasureExpression(cube: ReportCube, key: string): string {
  const measure = cube.measures.find((m) => m.key === key);

  if (!measure) {
    throw new Error(`[ReportEngine] Cube "${cube.key}": no measure with key "${key}".`);
  }

  if (measure.kind === 'aggregate') {
    return `${measure.aggregateFunction}(${measure.expression})`;
  }

  const numerator = compileMeasureExpression(cube, measure.numerator);
  const denominator = compileMeasureExpression(cube, measure.denominator);
  return `(${numerator})::numeric / NULLIF((${denominator})::numeric, 0)`;
}

/** Options passed to `buildAndExecute` for extra binds (e.g. tenant values). */
export interface BuildExecuteOptions {
  /** Named bind parameters merged with any builder-generated binds. */
  binds?: Record<string, unknown>;
  /** LIMIT — overrides default (no limit for base queries). */
  limit?: number;
  /** OFFSET for pagination. */
  offset?: number;
  /**
   * Additional WHERE predicates (already parametrized, e.g. tenant predicates).
   * These are AND-joined with any selection filters.
   */
  extraWhere?: string[];
  /**
   * Additional HAVING predicates (already parametrized, e.g. measure filters in server mode).
   */
  extraHaving?: string[];
  /** Override ORDER BY clause. */
  orderBy?: string;
  /** When true, build a COUNT query over the GROUP BY subquery instead of returning rows. */
  countOnly?: boolean;
}

/** Raw builder result before result-mode processing. */
export interface BuilderResult {
  columns: ColumnMeta[];
  rows: unknown[][];
  meta: { mode: 'client' | 'server'; total: number | null };
}

/**
 * Builds and executes a GROUP BY SQL query for a given cube and selection.
 *
 * Design rules (D6 in design.md; F3 cutover — design decision: report-engine
 * does NOT go through the Drizzle aggregation port, D3c):
 * - Uses a raw `pg.Pool` — no Sequelize, no Drizzle/Knex.
 * - Only parametrized binds — NEVER interpolates user-supplied values as strings.
 *   SQL is built with NAMED placeholders (`$bindKey`, matching the incumbent's
 *   Sequelize BIND syntax so `ReportTenantScoper` needed zero changes) and
 *   translated to `pg`'s native positional form (`$1, $2, …` + an ordered
 *   `values` array) immediately before execution — see `toPositionalParams`.
 * - Does NOT apply tenant predicates by itself (added by ReportTenantScoper before calling).
 * - Does NOT apply pagination (handled by result-mode layer above).
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
@Injectable()
export class ReportQueryBuilder {
  constructor(
    @Inject(REPORT_DB_POOL)
    private readonly pool: Pool,
  ) {}

  /**
   * Builds the GROUP BY SQL from the cube + selection, merges extra predicates,
   * executes via `pg.Pool#query`, and returns `{ columns, rows, meta }`.
   *
   * @param cube              - The cube definition (whitelist).
   * @param selection         - The selected dimensions and measures.
   * @param tenantPredicates  - Pre-built tenant WHERE predicates (parametrized strings).
   * @param options           - Additional limits, offsets, binds, etc.
   */
  async buildAndExecute(
    cube: ReportCube,
    selection: ReportSelection,
    tenantPredicates: string[],
    options: BuildExecuteOptions = {},
  ): Promise<BuilderResult> {
    const { sql, bind } = this.buildSql(cube, selection, tenantPredicates, options);
    const { text, values } = this.toPositionalParams(sql, bind);

    const result = await this.pool.query<Record<string, unknown>>(text, values);
    const rawRows = result.rows;

    // countOnly path: the query is `SELECT COUNT(*) AS count FROM (...)`.
    // The result is a single row { count: '<n>' } — do NOT route through
    // objectsToArrays (which maps by selection column keys, not 'count') or
    // the value becomes undefined and extractGroupCount returns 0 (meta.total always 0).
    if (options.countOnly) {
      const firstRow = rawRows[0] ?? {};
      // COUNT(*) aliased as "count"; return as a one-element array row.
      const countValue = firstRow['count'] ?? firstRow['COUNT(*)'] ?? 0;
      return {
        columns: [],
        rows: [[countValue]],
        meta: { mode: cube.resultMode, total: null },
      };
    }

    const columns = this.buildColumnMeta(cube, selection);
    // Convert plain objects (keyed by column alias) to ordered value arrays.
    const rows = this.objectsToArrays(rawRows, columns);

    return {
      columns,
      rows,
      meta: {
        mode: cube.resultMode,
        total: null,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Column metadata (dimensions first, then measures — spec requirement)
  // ---------------------------------------------------------------------------

  buildColumnMeta(cube: ReportCube, selection: ReportSelection): ColumnMeta[] {
    const dimsByKey = new Map(cube.dimensions.map((d) => [d.key, d]));
    const measuresByKey = new Map(cube.measures.map((m) => [m.key, m]));

    const dimColumns: ColumnMeta[] = selection.dimensions.map((key) => {
      const dim = dimsByKey.get(key);
      // label is resolved from display.label; the top-level label field was removed
      // (design correction: all presentational config lives in display).
      const dimMeta: ColumnMeta = {
        key,
        type: 'dimension' as const,
        label: dim?.display?.label ?? dim?.key ?? key,
      };
      if (dim?.display !== undefined) {
        dimMeta.display = dim.display;
      }
      return dimMeta;
    });

    const measureColumns: ColumnMeta[] = selection.measures.map((key) => {
      const measure = measuresByKey.get(key);
      // label is resolved from display.label; the top-level label field was removed.
      const measureMeta: ColumnMeta = {
        key,
        type: 'measure' as const,
        label: measure?.display?.label ?? measure?.key ?? key,
        unit: measure?.unit,
      };
      if (measure?.display !== undefined) {
        measureMeta.display = measure.display;
      }
      return measureMeta;
    });

    // Dimensions FIRST, then measures — required by spec.
    return [...dimColumns, ...measureColumns];
  }

  // ---------------------------------------------------------------------------
  // SQL construction — parametrized binds only, no string interpolation
  // ---------------------------------------------------------------------------

  buildSql(
    cube: ReportCube,
    selection: ReportSelection,
    tenantPredicates: string[],
    options: BuildExecuteOptions = {},
  ): { sql: string; bind: Record<string, unknown> } {
    const bind: Record<string, unknown> = { ...options.binds };

    const selectParts = this.buildSelectParts(cube, selection);
    const fromClause = cube.primaryTableSql;
    const joinClauses = this.buildJoinClauses(cube);
    const wherePredicates = [
      ...tenantPredicates,
      ...(cube.baseFilter ?? []),
      ...(options.extraWhere ?? []),
    ];
    const groupByParts = this.buildGroupByParts(cube, selection);
    const havingPredicates = options.extraHaving ?? [];

    let sql = `SELECT ${selectParts.join(', ')} FROM ${fromClause}`;

    if (joinClauses.length > 0) {
      sql += ` ${joinClauses.join(' ')}`;
    }

    if (wherePredicates.length > 0) {
      sql += ` WHERE ${wherePredicates.join(' AND ')}`;
    }

    if (groupByParts.length > 0) {
      sql += ` GROUP BY ${groupByParts.join(', ')}`;
    }

    if (havingPredicates.length > 0) {
      sql += ` HAVING ${havingPredicates.join(' AND ')}`;
    }

    if (options.orderBy) {
      sql += ` ORDER BY ${options.orderBy}`;
    }

    if (options.limit !== undefined) {
      sql += ` LIMIT $reportLimit`;
      bind['reportLimit'] = options.limit;
    }

    if (options.offset !== undefined) {
      sql += ` OFFSET $reportOffset`;
      bind['reportOffset'] = options.offset;
    }

    if (options.countOnly) {
      // Wrap the full GROUP BY query as a subquery and count the resulting groups.
      // This gives the number of distinct dimension-value groups, not the source row count —
      // which is what server-mode pagination needs for its `meta.total` field.
      // The "AS count" alias is required: buildAndExecute reads rawRows[0]['count'] in the
      // countOnly branch — without the alias the key would be 'COUNT(*)' (driver-dependent).
      sql = `SELECT COUNT(*) AS count FROM (${sql}) AS _report_count_subquery`;
    }

    return { sql, bind };
  }

  // ---------------------------------------------------------------------------
  // SELECT clause — dimension expressions + aggregate(measure expressions)
  // ---------------------------------------------------------------------------

  private buildSelectParts(cube: ReportCube, selection: ReportSelection): string[] {
    const dimsByKey = new Map(cube.dimensions.map((d) => [d.key, d]));

    const dimParts = selection.dimensions.map((key) => {
      const dim = dimsByKey.get(key);
      return `${dim.expression} AS "${key}"`;
    });

    const measureParts = selection.measures.map((key) => {
      return `${compileMeasureExpression(cube, key)} AS "${key}"`;
    });

    return [...dimParts, ...measureParts];
  }

  // ---------------------------------------------------------------------------
  // ORDER BY with deterministic tie-breaker (moved from ServerMode — shared by
  // both result modes once group 4 wires client mode through the same path)
  // ---------------------------------------------------------------------------

  /**
   * Builds an ORDER BY clause from the requested sort plus a deterministic
   * tie-breaking secondary column. The tie-breaker is the first selected
   * dimension expression (already in GROUP BY, therefore valid in ORDER BY).
   * A measure sort term (including a `ratio`) is rendered via
   * `compileMeasureExpression`, so it is the SAME expression used in SELECT.
   */
  buildOrderBy(cube: ReportCube, selection: ReportSelection, sort: ReportSort[]): string {
    const dimsByKey = new Map(cube.dimensions.map((d) => [d.key, d]));
    const measureKeys = new Set(cube.measures.map((m) => m.key));

    const primaryParts = sort
      .map((s) => {
        const dim = dimsByKey.get(s.id);

        if (dim) {
          return `${dim.expression} ${s.desc ? 'DESC' : 'ASC'}`;
        }

        if (measureKeys.has(s.id)) {
          return `${compileMeasureExpression(cube, s.id)} ${s.desc ? 'DESC' : 'ASC'}`;
        }

        return null;
      })
      .filter((p): p is string => p !== null);

    // Deterministic tie-breaker (design D6): ONLY the first SELECTED dimension —
    // NEVER cube.dimensions[0] (F4 gate finding). A cube dimension that is not part
    // of THIS selection is not in GROUP BY, so ordering by it is a Postgres error.
    // With zero selected dimensions there is no tie-breaker at all: a no-dimension
    // aggregate returns exactly one row, so nothing needs breaking a tie on.
    const tieBreakerKey = selection.dimensions[0];
    const tieBreakerDim = tieBreakerKey ? dimsByKey.get(tieBreakerKey) : undefined;

    const primaryKeys = new Set(sort.map((s) => s.id));
    const needsTieBreaker = tieBreakerDim && !primaryKeys.has(tieBreakerDim.key);

    const allParts = [...primaryParts];

    if (needsTieBreaker) {
      // Covers both "explicit sort, dimension not already a term" and "no sort at
      // all, a dimension IS selected" — the latter has an empty primaryKeys set, so
      // `!primaryKeys.has(...)` is true and this branch fires unconditionally.
      allParts.push(`${tieBreakerDim.expression} ASC`);
    }

    return allParts.join(', ');
  }

  // ---------------------------------------------------------------------------
  // JOIN clauses — taken verbatim from the cube definition (safe: cube-level trust)
  // ---------------------------------------------------------------------------

  private buildJoinClauses(cube: ReportCube): string[] {
    if (!cube.joins) {
      return [];
    }

    return cube.joins.map((join) => join.sql);
  }

  // ---------------------------------------------------------------------------
  // GROUP BY clause — only dimension expressions
  // ---------------------------------------------------------------------------

  private buildGroupByParts(cube: ReportCube, selection: ReportSelection): string[] {
    const dimsByKey = new Map(cube.dimensions.map((d) => [d.key, d]));

    return selection.dimensions.map((key) => {
      const dim = dimsByKey.get(key);
      return dim.expression;
    });
  }

  // ---------------------------------------------------------------------------
  // Row conversion: driver plain objects → column-ordered arrays
  // ---------------------------------------------------------------------------

  private objectsToArrays(objects: Record<string, unknown>[], columns: ColumnMeta[]): unknown[][] {
    return objects.map((obj) => columns.map((col) => obj[col.key]));
  }

  // ---------------------------------------------------------------------------
  // Named-bind → positional translation (F3 cutover)
  // ---------------------------------------------------------------------------

  /**
   * Translates SQL built with NAMED placeholders (`$bindKey`, the incumbent's
   * Sequelize BIND syntax — kept unchanged so `ReportTenantScoper` and
   * `buildSql` needed zero changes) into `pg`'s native positional form
   * (`$1, $2, …`) plus an ordered `values` array.
   *
   * BR-REPORT-001/BR-REPORT-002 byte-equivalence: this is a pure text
   * substitution — it does not alter predicate structure (`= ANY(...)`,
   * `&& ...`, the `IS NULL OR` wrapping) in any way, only the placeholder
   * token. The SAME name referenced more than once resolves to the SAME
   * positional index (first-occurrence order), matching Sequelize's own
   * named-bind resolution semantics.
   *
   * Unknown `$identifier` tokens (not present in `bind`) are left untouched —
   * they are not one of our named binds, so silently coercing them would be
   * wrong; a genuinely stray token surfaces as a Postgres syntax/param error
   * rather than a silently mis-scoped query.
   */
  private toPositionalParams(
    sqlText: string,
    bind: Record<string, unknown>,
  ): { text: string; values: unknown[] } {
    const values: unknown[] = [];
    const positionByName = new Map<string, number>();

    const text = sqlText.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (token, name: string) => {
      if (!(name in bind)) {
        return token;
      }

      let position = positionByName.get(name);
      if (position === undefined) {
        values.push(bind[name]);
        position = values.length;
        positionByName.set(name, position);
      }

      return `$${position}`;
    });

    return { text, values };
  }
}
