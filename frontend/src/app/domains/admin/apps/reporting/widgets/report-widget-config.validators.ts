/**
 * Config validation for the three report widgets (design D7, tasks.md 3.4).
 *
 * One exported function per widget, each fitting the `AuroraWidgetConfigContract`
 * ("config": unknown, "context"?: unknown) => WidgetConfigValidation) shape so a
 * `provideWidget(...)` call in group 4 can wire it directly with no adapter.
 *
 * Two phases run wherever the widget calls with the matching `context` field:
 *   - structural (always): shape of `{ version, reportId, filters, mapping }` —
 *     runs BEFORE any context check; a structural failure short-circuits, so the
 *     widget never executes on a malformed configuration (D7 phase 1).
 *   - columns (`context.resultColumns` present): every mapped column must exist
 *     in the executed result, with the role the visualization requires (D7
 *     phase 3).
 * A third, editor-only phase runs only when `context.filterDescriptors` is
 * present — the widget itself never supplies it, since it never queries the
 * catalog (D7): every configured filter key must be a declared `dateRange`
 * descriptor that allows the `within` operator.
 *
 * No Angular imports — pure functions, unit-testable without the JIT compiler.
 */
import type { FilterDescriptor, ReportColumnMeta, WidgetConfigValidation } from '@aurora';
import type { PeriodUnit, RelativePeriod } from './relative-period';
import type { ReportWidgetValidationContext } from './report-widget-config.types';

/** The current contract version (design D7 / AuroraWidgetConfigContract.version). */
export const REPORT_WIDGET_CONFIG_VERSION = 1;

// ---------------------------------------------------------------------------
// Primitive guards
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1;
}

const PERIOD_UNITS = ['day', 'week', 'month', 'quarter', 'year'] as const;

function isPeriodUnit(value: unknown): value is PeriodUnit {
  return typeof value === 'string' && (PERIOD_UNITS as readonly string[]).includes(value);
}

/**
 * A persisted filter's period MUST be `offset: 0 | -1` (D7) — the wider range a
 * comparison run steps through (-2, -3, …) is an internal, never-persisted value
 * produced by `previousPeriod`/`resolvePreviousPeriod`, never something the editor
 * or a stored config can express.
 */
function isValidRelativePeriod(value: unknown): value is RelativePeriod {
  if (!isRecord(value)) {
    return false;
  }
  if (value['mode'] === 'rolling') {
    return isPositiveInteger(value['amount']) && isPeriodUnit(value['unit']);
  }
  if (value['mode'] === 'calendar') {
    return isPeriodUnit(value['unit']) && (value['offset'] === 0 || value['offset'] === -1);
  }
  return false;
}

// ---------------------------------------------------------------------------
// Shared structural checks
// ---------------------------------------------------------------------------

/**
 * Validates `{ version, reportId, filters }`, pushing a reason per violation.
 * Returns the config narrowed to a record so callers can keep reading fields
 * (e.g. `mapping`) without re-checking `isRecord` — `undefined` only when the
 * value is not an object at all.
 */
function validateBaseShape(
  config: unknown,
  reasons: string[],
): Record<string, unknown> | undefined {
  if (!isRecord(config)) {
    reasons.push('Configuration must be an object.');
    return undefined;
  }

  if (config['version'] !== REPORT_WIDGET_CONFIG_VERSION) {
    reasons.push(`Configuration version must be ${REPORT_WIDGET_CONFIG_VERSION}.`);
  }

  if (!isNonEmptyString(config['reportId'])) {
    reasons.push('reportId is required.');
  }

  const filters = config['filters'];
  if (!isRecord(filters)) {
    reasons.push('filters must be an object.');
  } else {
    for (const [key, period] of Object.entries(filters)) {
      if (!isValidRelativePeriod(period)) {
        reasons.push(`filters.${key} is not a valid relative period.`);
      }
    }
  }

  return config;
}

/** A non-empty array of non-empty strings, or `undefined` (with a reason pushed) otherwise. */
function validateColumnList(value: unknown, path: string, reasons: string[]): string[] | undefined {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isNonEmptyString)) {
    reasons.push(`${path} must be a non-empty list of column keys.`);
    return undefined;
  }
  return value;
}

// ---------------------------------------------------------------------------
// Context-dependent checks (D7 phases 2 editor-only and 3)
// ---------------------------------------------------------------------------

function validateFilterDescriptors(
  filters: Record<string, unknown>,
  filterDescriptors: FilterDescriptor[],
  reasons: string[],
): void {
  for (const key of Object.keys(filters)) {
    const descriptor = filterDescriptors.find((d) => d.id === key);
    if (
      !descriptor ||
      descriptor.widget !== 'dateRange' ||
      !descriptor.operators.includes('within')
    ) {
      reasons.push(`filters.${key} is not a declared dateRange filter with the within operator.`);
    }
  }
}

function validateColumnsPresent(
  columns: string[],
  resultColumns: ReportColumnMeta[],
  path: string,
  reasons: string[],
): void {
  const keys = new Set(resultColumns.map((c) => c.key));
  for (const column of columns) {
    if (!keys.has(column)) {
      reasons.push(`${path} "${column}" is not present in the report result.`);
    }
  }
}

function toContext(context: unknown): ReportWidgetValidationContext | undefined {
  return context as ReportWidgetValidationContext | undefined;
}

function toResult(reasons: string[]): WidgetConfigValidation {
  return reasons.length === 0 ? { valid: true } : { valid: false, reasons };
}

// ---------------------------------------------------------------------------
// Value widget
// ---------------------------------------------------------------------------

export function validateValueWidgetConfig(
  config: unknown,
  context?: unknown,
): WidgetConfigValidation {
  const reasons: string[] = [];
  const record = validateBaseShape(config, reasons);
  const mapping = record?.['mapping'];

  let columns: string[] | undefined;
  if (!isRecord(mapping)) {
    reasons.push('mapping is required.');
  } else {
    columns = validateColumnList(mapping['columns'], 'mapping.columns', reasons);
    if (!isNonNegativeInteger(mapping['rowIndex'])) {
      reasons.push('mapping.rowIndex must be a non-negative integer.');
    }
    if (typeof mapping['compare'] !== 'boolean') {
      reasons.push('mapping.compare must be a boolean.');
    }
  }

  if (reasons.length > 0) {
    return toResult(reasons);
  }

  const ctx = toContext(context);
  if (ctx?.filterDescriptors) {
    validateFilterDescriptors(
      record!['filters'] as Record<string, unknown>,
      ctx.filterDescriptors,
      reasons,
    );
  }
  if (ctx?.resultColumns && columns) {
    validateColumnsPresent(columns, ctx.resultColumns, 'mapping.columns', reasons);
  }

  return toResult(reasons);
}

// ---------------------------------------------------------------------------
// Series widget
// ---------------------------------------------------------------------------

export function validateSeriesWidgetConfig(
  config: unknown,
  context?: unknown,
): WidgetConfigValidation {
  const reasons: string[] = [];
  const record = validateBaseShape(config, reasons);
  const mapping = record?.['mapping'];

  let x: string | undefined;
  let y: string[] | undefined;
  if (!isRecord(mapping)) {
    reasons.push('mapping is required.');
  } else {
    if (isNonEmptyString(mapping['x'])) {
      x = mapping['x'];
    } else {
      reasons.push('mapping.x is required.');
    }
    y = validateColumnList(mapping['y'], 'mapping.y', reasons);
    if (mapping['chartType'] !== 'line' && mapping['chartType'] !== 'bar') {
      reasons.push('mapping.chartType must be "line" or "bar".');
    }
  }

  if (reasons.length > 0) {
    return toResult(reasons);
  }

  const ctx = toContext(context);
  if (ctx?.filterDescriptors) {
    validateFilterDescriptors(
      record!['filters'] as Record<string, unknown>,
      ctx.filterDescriptors,
      reasons,
    );
  }
  if (ctx?.resultColumns) {
    const roleByKey = new Map(ctx.resultColumns.map((c) => [c.key, c.role]));
    if (x) {
      const role = roleByKey.get(x);
      if (role === undefined) {
        reasons.push(`mapping.x "${x}" is not present in the report result.`);
      } else if (role !== 'dimension') {
        reasons.push(`mapping.x "${x}" must be a dimension column.`);
      }
    }
    for (const column of y ?? []) {
      const role = roleByKey.get(column);
      if (role === undefined) {
        reasons.push(`mapping.y "${column}" is not present in the report result.`);
      } else if (role !== 'measure') {
        reasons.push(`mapping.y "${column}" must be a measure column.`);
      }
    }
  }

  return toResult(reasons);
}

// ---------------------------------------------------------------------------
// Table widget
// ---------------------------------------------------------------------------

export function validateTableWidgetConfig(
  config: unknown,
  context?: unknown,
): WidgetConfigValidation {
  const reasons: string[] = [];
  const record = validateBaseShape(config, reasons);
  const mapping = record?.['mapping'];

  let columns: string[] | undefined;
  if (!isRecord(mapping)) {
    reasons.push('mapping is required.');
  } else {
    columns = validateColumnList(mapping['columns'], 'mapping.columns', reasons);
    const limit = mapping['limit'];
    if (!isPositiveInteger(limit) || limit > 50) {
      reasons.push('mapping.limit must be an integer between 1 and 50.');
    }
  }

  if (reasons.length > 0) {
    return toResult(reasons);
  }

  const ctx = toContext(context);
  if (ctx?.filterDescriptors) {
    validateFilterDescriptors(
      record!['filters'] as Record<string, unknown>,
      ctx.filterDescriptors,
      reasons,
    );
  }
  if (ctx?.resultColumns && columns) {
    validateColumnsPresent(columns, ctx.resultColumns, 'mapping.columns', reasons);
  }

  return toResult(reasons);
}
