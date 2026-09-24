import type { ReportCube, ReportFilter } from './report-cube.types.js';
import { REPORT_FILTER_OPERATORS } from './report-filter-operators.js';
import { compileMeasureExpression } from './report-query.builder.js';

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
    if (measure) {
      const predicate = operatorEntry.compile(
        { kind: 'expression', sql: compileMeasureExpression(cube, measure.key) },
        filter.value,
        bindKey,
      );
      having.push(predicate.sql);
      Object.assign(binds, predicate.binds);
      return;
    }

    // Unknown filter id — the selection validator catches this upstream; skip
    // rather than throw a second time.
  });

  return { where, having, binds };
}
