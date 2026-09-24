import { checkCardinality } from './report-cardinality.guard.js';
import type { CubeFilter, ReportCube, ReportFilterOperator } from './report-cube.types.js';
import { REPORT_FILTER_WIDGET_OPERATOR } from './report-cube.types.js';
import { validateReportSelection } from './report-selection.validator.js';

/**
 * Target kinds each operator accepts, for STRUCTURAL boot-time checks only (a
 * declared filter's operator must accept its target's kind). The authoritative
 * runtime registry (value validation + SQL compilation) is
 * `REPORT_FILTER_OPERATORS` in `report-filter-operators.ts` (design D5) — this
 * small local table exists so the cube validator has no dependency on that
 * module's `assertValue`/`compile` machinery, only on which target kinds an
 * operator accepts.
 */
const OPERATOR_TARGET_KINDS: Record<ReportFilterOperator, ReadonlyArray<'expression' | 'interval'>> = {
  eq: ['expression'],
  gte: ['expression'],
  within: ['interval'],
};

/**
 * Validates a cube at registration time:
 *   1. Every dimension, measure, and declared-filter key is unique (D1: `tenantColumns`
 *      dropped the per-alias requirement — see "Tenant scoping per declared tenant column").
 *   2. Every `ratio` measure references two existing `aggregate` measures (D7).
 *   3. Every declared `CubeFilter` uses operators that accept its target's kind, and its
 *      widget's emitted operator is among the declared operators (D4).
 *   4. Every declared `systemReports[].selection` is within the cube's own whitelist and
 *      cardinality-safe.
 *
 * Throws at registration / module-init time — before any SQL is built.
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 *
 * @throws {Error} naming the cube and the first violation found.
 */
export function validateCubeRegistration(cube: ReportCube): void {
  validateKeyUniqueness(cube);
  validateRatioMeasures(cube);
  validateDeclaredFilters(cube);
  validateSystemReports(cube);
}

/**
 * Every dimension, measure and declared-filter key must be unique within the cube:
 * selection filters/sort resolve an `id` against the union of the three, so a
 * collision would make that id ambiguous.
 */
function validateKeyUniqueness(cube: ReportCube): void {
  const seen = new Set<string>();
  const allKeys = [
    ...cube.dimensions.map((d) => d.key),
    ...cube.measures.map((m) => m.key),
    ...(cube.filters ?? []).map((f) => f.key),
  ];

  for (const key of allKeys) {
    if (seen.has(key)) {
      throw new Error(
        `[ReportEngine] Cube "${cube.key}": duplicate key "${key}" across dimensions/measures/` +
          `declared filters. Every dimension, measure and declared filter key must be unique ` +
          `within a cube — selection filters and sort resolve an id against their union.`,
      );
    }
    seen.add(key);
  }
}

/**
 * Every `ratio` measure must reference two `aggregate` measures of the SAME cube by key.
 * A ratio referencing an unknown key, or another ratio (no nested ratios), fails
 * registration (D7).
 */
function validateRatioMeasures(cube: ReportCube): void {
  const measuresByKey = new Map(cube.measures.map((m) => [m.key, m]));

  for (const measure of cube.measures) {
    if (measure.kind !== 'ratio') {
      continue;
    }

    for (const baseKey of [measure.numerator, measure.denominator]) {
      const base = measuresByKey.get(baseKey);

      if (!base) {
        throw new Error(
          `[ReportEngine] Cube "${cube.key}": ratio measure "${measure.key}" references ` +
            `unknown measure "${baseKey}". A ratio's numerator and denominator must be keys ` +
            `of existing aggregate measures of the same cube.`,
        );
      }

      if (base.kind !== 'aggregate') {
        throw new Error(
          `[ReportEngine] Cube "${cube.key}": ratio measure "${measure.key}" references ` +
            `"${baseKey}", which is not an aggregate measure. A ratio cannot reference another ` +
            `ratio (no nested ratios).`,
        );
      }
    }
  }
}

/**
 * Every declared `CubeFilter` must list at least one operator, every listed operator
 * must accept the filter's target kind, and the widget's emitted operator must be
 * among the declared operators (D4).
 */
function validateDeclaredFilters(cube: ReportCube): void {
  for (const filter of cube.filters ?? []) {
    assertHasOperators(cube, filter);
    assertOperatorsAcceptTarget(cube, filter);
    assertWidgetOperatorDeclared(cube, filter);
  }
}

function assertHasOperators(cube: ReportCube, filter: CubeFilter): void {
  if (filter.operators.length === 0) {
    throw new Error(
      `[ReportEngine] Cube "${cube.key}": declared filter "${filter.key}" must list at least ` +
        `one operator.`,
    );
  }
}

function assertOperatorsAcceptTarget(cube: ReportCube, filter: CubeFilter): void {
  for (const operator of filter.operators) {
    const acceptedTargetKinds = OPERATOR_TARGET_KINDS[operator];

    if (!acceptedTargetKinds.includes(filter.target.kind)) {
      throw new Error(
        `[ReportEngine] Cube "${cube.key}": declared filter "${filter.key}" lists operator ` +
          `"${operator}", which does not accept a target of kind "${filter.target.kind}". ` +
          `"${operator}" accepts: [${acceptedTargetKinds.join(', ')}].`,
      );
    }
  }
}

function assertWidgetOperatorDeclared(cube: ReportCube, filter: CubeFilter): void {
  const widgetOperator = REPORT_FILTER_WIDGET_OPERATOR[filter.widget];

  if (!filter.operators.includes(widgetOperator)) {
    throw new Error(
      `[ReportEngine] Cube "${cube.key}": declared filter "${filter.key}" has widget ` +
        `"${filter.widget}", which emits operator "${widgetOperator}" — add it to the filter's ` +
        `"operators" list.`,
    );
  }
}

/**
 * Validates each declared `systemReports` entry:
 *   - `name` must be unique within the cube (case-sensitive, after trim) — it is
 *     the find-or-create key the seeder uses, so a duplicate would be silently
 *     swallowed at seed time.
 *   - `selection` must pass the cube's own whitelist (`validateReportSelection`)
 *     and the cardinality guard (`checkCardinality`) — the same rules the runtime
 *     applies to any selection, run here so an invalid curated instance fails the
 *     boot instead of execution.
 *
 * @throws {Error} naming the cube, the offending system report instance, and the
 *   underlying violation. The original typed error is preserved as `cause`.
 */
function validateSystemReports(cube: ReportCube): void {
  if (!cube.systemReports || cube.systemReports.length === 0) {
    throw new Error(
      `[ReportEngine] Cube "${cube.key}" does not declare any systemReports. ` +
        `Every registered cube MUST declare at least one curated system report so it stays ` +
        `discoverable in the catalog (BR-REPORT: system-report-required). ` +
        `Add a systemReports: [{ name, selection: { dimensions, measures } }] entry to the cube definition.`,
    );
  }

  const seenNames = new Set<string>();

  for (const systemReport of cube.systemReports) {
    const normalizedName = systemReport.name.trim();
    if (seenNames.has(normalizedName)) {
      throw new Error(
        `[ReportEngine] Cube "${cube.key}": duplicate systemReports name "${normalizedName}". ` +
          `The name is the find-or-create key for seeding — every declared system report must have a unique name.`,
      );
    }
    seenNames.add(normalizedName);

    try {
      validateReportSelection(cube, systemReport.selection);
      checkCardinality(cube, systemReport.selection);
    } catch (error) {
      // The inner message already carries the '[ReportEngine] Cube "…"' prefix —
      // append only the instance context and keep the typed original as cause.
      throw new Error(
        `${(error as Error).message} (declared by system report "${systemReport.name}" — validated at cube registration)`,
        { cause: error },
      );
    }
  }
}
