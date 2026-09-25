import type {
  ReportFilterOperator,
  ReportFilterTarget,
  ReportFilterValue,
} from './report-cube.types.js';

/** A compiled SQL predicate — value(s) always bound, never interpolated into `sql`. */
export interface CompiledPredicate {
  sql: string;
  binds: Record<string, unknown>;
}

/** Context passed to `assertValue` so error messages name the offending cube + filter. */
export interface ReportFilterValueContext {
  cubeKey: string;
  filterId: string;
}

/**
 * One entry per operator in the registry (D5 in design.md): declares which target
 * kinds it accepts, validates the filter value, and compiles a bound-parameter
 * predicate.
 */
export interface ReportFilterOperatorEntry {
  targetKinds: ReadonlyArray<ReportFilterTarget['kind']>;
  /** @throws when the value does not satisfy this operator's value contract. */
  assertValue(value: ReportFilterValue, context: ReportFilterValueContext): void;
  compile(target: ReportFilterTarget, value: ReportFilterValue, bindKey: string): CompiledPredicate;
}

/** ISO-8601 instant with an explicit offset (`Z` or `±HH:MM`) — rejects a date-only value. */
const ISO_INSTANT_WITH_OFFSET =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/;

function isValidIsoInstant(value: string): boolean {
  return ISO_INSTANT_WITH_OFFSET.test(value) && Number.isFinite(Date.parse(value));
}

/** Count of the `text`/`number`/`boolean` scalar fields present on the value. */
function countScalarFields(value: ReportFilterValue): number {
  let count = 0;
  if (value.text !== undefined) count++;
  if (value.number !== undefined) count++;
  if (value.boolean !== undefined) count++;
  return count;
}

function scalarValueOf(value: ReportFilterValue): string | number | boolean {
  if (value.text !== undefined) return value.text;
  if (value.number !== undefined) return value.number;
  return value.boolean as boolean;
}

function fail(context: ReportFilterValueContext, message: string): never {
  throw new Error(
    `[ReportEngine] Cube "${context.cubeKey}": filter "${context.filterId}" ${message}`,
  );
}

const eqEntry: ReportFilterOperatorEntry = {
  targetKinds: ['expression'],
  assertValue(value, context) {
    const count = countScalarFields(value);
    if (count !== 1) {
      fail(
        context,
        `must carry exactly one of "text", "number" or "boolean" for operator "eq" (got ${count}).`,
      );
    }
  },
  compile(target, value, bindKey) {
    if (target.kind !== 'expression') {
      throw new Error('[ReportEngine] "eq" requires an expression target.');
    }
    return { sql: `(${target.sql}) = $${bindKey}`, binds: { [bindKey]: scalarValueOf(value) } };
  },
};

const gteEntry: ReportFilterOperatorEntry = {
  targetKinds: ['expression'],
  assertValue(value, context) {
    if (value.number === undefined || !Number.isFinite(value.number)) {
      fail(context, `must carry a finite "number" for operator "gte".`);
    }
  },
  compile(target, value, bindKey) {
    if (target.kind !== 'expression') {
      throw new Error('[ReportEngine] "gte" requires an expression target.');
    }
    return { sql: `(${target.sql}) >= $${bindKey}`, binds: { [bindKey]: value.number } };
  },
};

const withinEntry: ReportFilterOperatorEntry = {
  targetKinds: ['interval'],
  assertValue(value, context) {
    const extraKeys = Object.keys(value).filter((key) => key !== 'from' && key !== 'to');
    if (extraKeys.length > 0) {
      fail(
        context,
        `must carry only "from" and "to" for operator "within" (unexpected: ${extraKeys.join(', ')}).`,
      );
    }
    if (typeof value.from !== 'string' || !isValidIsoInstant(value.from)) {
      fail(
        context,
        `must carry "from" as an ISO-8601 instant with an explicit offset for operator "within".`,
      );
    }
    if (typeof value.to !== 'string' || !isValidIsoInstant(value.to)) {
      fail(
        context,
        `must carry "to" as an ISO-8601 instant with an explicit offset for operator "within".`,
      );
    }
  },
  compile(target, value, bindKey) {
    if (target.kind !== 'interval') {
      throw new Error('[ReportEngine] "within" requires an interval target.');
    }
    const fromKey = `${bindKey}_from`;
    const toKey = `${bindKey}_to`;
    return {
      sql: `(${target.startSql}) >= $${fromKey} AND (${target.endSql}) < $${toKey}`,
      binds: { [fromKey]: value.from, [toKey]: value.to },
    };
  },
};

/**
 * The operator registry. Typed as `Record<ReportFilterOperator, …>` so the compiler
 * demands an entry for every operator declared in `REPORT_FILTER_OPERATOR` — adding
 * one operator is one const member + one entry here (D5).
 */
export const REPORT_FILTER_OPERATORS: Record<ReportFilterOperator, ReportFilterOperatorEntry> = {
  eq: eqEntry,
  gte: gteEntry,
  within: withinEntry,
};

/** Operators allowed for a dimension filter (D5/spec: `eq` for a dimension). */
export const DIMENSION_FILTER_OPERATORS: readonly ReportFilterOperator[] = ['eq'];

/** Operators allowed for a measure filter (D5/spec: `gte` for a measure). */
export const MEASURE_FILTER_OPERATORS: readonly ReportFilterOperator[] = ['gte'];
