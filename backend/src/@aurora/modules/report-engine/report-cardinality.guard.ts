import type { CubeMeasure, ReportCube, ReportSelection } from './report-cube.types.js';

/**
 * Aggregate functions that are unsafe when a measure's source table is on the
 * "one" side of a one-to-many join (fan-out risk: each value gets counted N times).
 *
 * COUNT is always safe: it counts distinct rows per group, not a per-row value.
 */
const FANOUT_UNSAFE_AGGREGATES = new Set(['SUM', 'AVG']);

/**
 * Checks that no selected measure would produce a silently incorrect result
 * due to row fan-out from a many-cardinality join.
 *
 * The rule (D2 in design.md):
 *   A SUM or AVG on a column from table T is unsafe when there exists ANY join
 *   with cardinality = 'many' that could multiply the rows of T.
 *
 * "One-side" tables: the primary table AND all one-cardinality join tables.
 * A many-cardinality join multiplies ALL rows in the result, so any SUM/AVG
 * on a one-side table is inflated — not just measures on the primary table.
 *
 * Extension — cross fan-out from multiple many-joins: with exactly ONE
 * many-join, a SUM/AVG on that many-join table's OWN column is safe (each
 * row of that table appears once per group, no multiplication). With TWO OR
 * MORE many-joins, every many-join table's rows get cross-multiplied by every
 * OTHER many-join (the SQL cross-joins their fan-outs), so a SUM/AVG on ANY
 * many-join table is ALSO unsafe in that case. There is no existing
 * "safe-measure" declarative escape hatch in `ReportCube` today — if one is
 * added later, it should be consulted here before throwing.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 *
 * @throws {CardinalityError} naming the first unsafe measure detected.
 */
export function checkCardinality(cube: ReportCube, selection: ReportSelection): void {
  const manyJoinAliases = collectManyJoinAliases(cube);

  if (manyJoinAliases.size === 0) {
    // No many-cardinality joins — all aggregations are safe.
    return;
  }

  // Build the set of "one-side" table aliases: the primary table plus all
  // one-cardinality join tables. Any measure on a one-side table is unsafe
  // when a many-cardinality join exists, because the many-join multiplies ALL
  // rows in the result — including those from one-side tables.
  const oneSideAliases = collectOneSideAliases(cube);

  // Cross fan-out risk: with 2+ many-joins, each many-join's rows are also
  // multiplied by every OTHER many-join's fan-out (see extension note above).
  const hasCrossFanoutRisk = manyJoinAliases.size > 1;

  const measuresByKey = new Map<string, CubeMeasure>(cube.measures.map((m) => [m.key, m]));

  for (const measureKey of selection.measures) {
    const measure = measuresByKey.get(measureKey);

    if (!measure) {
      // Unknown measure — whitelist validator will catch this; skip here.
      continue;
    }

    if (isMeasureUnsafe(measure, oneSideAliases, manyJoinAliases, hasCrossFanoutRisk)) {
      throw new CardinalityError(
        cube.key,
        measureKey,
        measure.aggregateFunction,
        measure.tableAlias,
      );
    }
  }
}

/**
 * Returns the set of table aliases that have a many-cardinality join.
 * These are the joins that can multiply rows of the primary table.
 */
function collectManyJoinAliases(cube: ReportCube): Set<string> {
  const result = new Set<string>();

  if (!cube.joins) {
    return result;
  }

  for (const join of cube.joins) {
    if (join.cardinality === 'many') {
      result.add(join.tableAlias);
    }
  }

  return result;
}

/**
 * Returns the set of "one-side" table aliases: the primary table and all
 * one-cardinality join tables. Any measure on a one-side table is unsafe
 * when the cube ALSO has a many-cardinality join, because the many-join
 * multiplies ALL rows in the result — including those from one-side tables.
 *
 * Example: orders (primary) + accounts (one-join) + order_items (many-join).
 * SUM(accounts.revenue) fans out: each account-row appears N times per item,
 * so the sum is inflated by N. The guard must catch this, not just primary-table measures.
 */
function collectOneSideAliases(cube: ReportCube): Set<string> {
  const result = new Set<string>();
  result.add(cube.primaryTableAlias);

  if (!cube.joins) {
    return result;
  }

  for (const join of cube.joins) {
    if (join.cardinality !== 'many') {
      result.add(join.tableAlias);
    }
  }

  return result;
}

/**
 * A measure is unsafe when its aggregate function is SUM or AVG (not
 * COUNT/MIN/MAX) AND either:
 * 1. Its `tableAlias` is on the "one" side of the result (primary table or
 *    one-join table) — inflated by ANY many-join's fan-out, OR
 * 2. Its `tableAlias` IS a many-join table itself, but there are 2+
 *    many-joins on the cube — cross fan-out: the OTHER many-join(s) multiply
 *    this table's rows too (SQL cross-joins the fan-outs together).
 *
 * The caller is responsible for only calling this when at least one many-join
 * exists (checkCardinality short-circuits when there are no many-joins at all).
 *
 * The logic: many-cardinality joins multiply ALL rows in the result set.
 * Any SUM/AVG on a one-side table gets inflated by the many-join factor. With
 * only ONE many-join, a SUM/AVG on that many-join table's OWN column is safe
 * (its rows appear exactly once per group). With TWO OR MORE many-joins, a
 * SUM/AVG on ANY many-join table is ALSO unsafe — it gets inflated by every
 * OTHER many-join's fan-out. COUNT(*) never has this problem — it counts
 * multiplied rows intentionally.
 */
function isMeasureUnsafe(
  measure: CubeMeasure,
  oneSideAliases: Set<string>,
  manyJoinAliases: Set<string>,
  hasCrossFanoutRisk: boolean,
): boolean {
  if (!FANOUT_UNSAFE_AGGREGATES.has(measure.aggregateFunction)) {
    return false;
  }

  if (oneSideAliases.has(measure.tableAlias)) {
    return true;
  }

  return hasCrossFanoutRisk && manyJoinAliases.has(measure.tableAlias);
}

/** Typed error for cardinality fan-out violations. */
export class CardinalityError extends Error {
  readonly cubeKey: string;
  readonly measureKey: string;
  readonly aggregateFunction: string;
  readonly tableAlias: string;

  constructor(cubeKey: string, measureKey: string, aggregateFunction: string, tableAlias: string) {
    super(
      `[ReportEngine] Cube "${cubeKey}": measure "${measureKey}" uses ${aggregateFunction} on table "${tableAlias}" ` +
        `but the cube has a many-cardinality join that would multiply rows of that table. ` +
        `This would produce a silently incorrect (inflated) result — the engine refuses to execute it. ` +
        `To fix: either change the join cardinality declaration if the join truly does not multiply rows, ` +
        `use COUNT instead of ${aggregateFunction}, or restructure the cube to avoid the fan-out.`,
    );
    this.name = 'CardinalityError';
    this.cubeKey = cubeKey;
    this.measureKey = measureKey;
    this.aggregateFunction = aggregateFunction;
    this.tableAlias = tableAlias;
  }
}
