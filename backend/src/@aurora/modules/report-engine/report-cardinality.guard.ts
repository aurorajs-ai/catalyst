import type { CubeMeasure, ReportCube, ReportSelection } from './report-cube.types';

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

  const measuresByKey = new Map<string, CubeMeasure>(cube.measures.map((m) => [m.key, m]));

  for (const measureKey of selection.measures) {
    const measure = measuresByKey.get(measureKey);

    if (!measure) {
      // Unknown measure — whitelist validator will catch this; skip here.
      continue;
    }

    if (isMeasureUnsafe(measure, oneSideAliases)) {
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
 * A measure is unsafe when:
 * 1. Its aggregate function is SUM or AVG (not COUNT/MIN/MAX), AND
 * 2. Its `tableAlias` is on the "one" side of the result (primary table or one-join table).
 *
 * The caller is responsible for only calling this when at least one many-join
 * exists (checkCardinality short-circuits when there are no many-joins at all).
 *
 * The logic: many-cardinality joins multiply ALL rows in the result set.
 * Any SUM/AVG on a one-side table gets inflated by the many-join factor.
 * COUNT(*) does not have this problem — it counts multiplied rows intentionally.
 */
function isMeasureUnsafe(measure: CubeMeasure, oneSideAliases: Set<string>): boolean {
  return (
    FANOUT_UNSAFE_AGGREGATES.has(measure.aggregateFunction) &&
    oneSideAliases.has(measure.tableAlias)
  );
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
