import type { CubeAggregateMeasure, ReportCube, ReportFilter } from './report-cube.types.js';
import { REPORT_FILTER_OPERATORS } from './report-filter-operators.js';

/** Compiled filter predicates, split by SQL clause (design D6). */
export interface CompiledFilters {
  where: string[];
  having: string[];
  binds: Record<string, unknown>;
}

/**
 * Compiles the effective filters into `WHERE` / `HAVING` predicates — ONE path
 * shared by both result modes (design D6). Resolution per filter id:
 *   - a dimension key            → `{ kind: 'expression', sql: dim.expression }` → where
 *   - a declared cube filter key → its own `target`                             → where
 *   - a measure key              → `{ kind: 'expression', sql: FN(expr) }`       → having
 *
 * A dimension filter applies whether or not the dimension is in the selection
 * (the caller passes only the filters to compile, not the selection).
 *
 * Bind keys are `filter_<index>` (`_from`/`_to` suffixes for `within`) — unique
 * per filter position, word-safe for `ReportQueryBuilder.toPositionalParams`.
 */
export function compileReportFilters(cube: ReportCube, filters: ReportFilter[]): CompiledFilters {
  const dimsByKey = new Map(cube.dimensions.map((d) => [d.key, d]));
  const measuresByKey = new Map(cube.measures.map((m) => [m.key, m]));
  const declaredFiltersByKey = new Map((cube.filters ?? []).map((f) => [f.key, f]));

  const where: string[] = [];
  const having: string[] = [];
  const binds: Record<string, unknown> = {};

  filters.forEach((filter, index) => {
    const bindKey = `filter_${index}`;
    const operatorEntry = REPORT_FILTER_OPERATORS[filter.operator];

    const dimension = dimsByKey.get(filter.id);
    if (dimension) {
      const predicate = operatorEntry.compile(
        { kind: 'expression', sql: dimension.expression },
        filter.value,
        bindKey,
      );
      where.push(predicate.sql);
      Object.assign(binds, predicate.binds);
      return;
    }

    const declaredFilter = declaredFiltersByKey.get(filter.id);
    if (declaredFilter) {
      const predicate = operatorEntry.compile(declaredFilter.target, filter.value, bindKey);
      where.push(predicate.sql);
      Object.assign(binds, predicate.binds);
      return;
    }

    const measure = measuresByKey.get(filter.id);
    if (measure && measure.kind === 'aggregate') {
      const predicate = operatorEntry.compile(
        { kind: 'expression', sql: compileAggregateMeasureExpression(measure) },
        filter.value,
        bindKey,
      );
      having.push(predicate.sql);
      Object.assign(binds, predicate.binds);
      return;
    }

    // Unknown filter id, or a filter targeting a `ratio` measure (out of scope until
    // the group-3 refactor wires the shared compileMeasureExpression here) — the
    // selection validator catches unknown ids upstream; skip rather than throw twice.
  });

  return { where, having, binds };
}

/**
 * Renders `FN(expression)` for an `aggregate` measure. This mirrors (temporarily)
 * `ReportQueryBuilder`'s own SELECT rendering — group 3 (measure kinds) introduces
 * the shared `compileMeasureExpression` in the builder module (covering `ratio`
 * measures too) and this function is refactored to call it, removing the
 * duplication. A measure filter targeting a `ratio` measure is out of scope until
 * that refactor lands.
 */
function compileAggregateMeasureExpression(measure: CubeAggregateMeasure): string {
  return `${measure.aggregateFunction}(${measure.expression})`;
}
