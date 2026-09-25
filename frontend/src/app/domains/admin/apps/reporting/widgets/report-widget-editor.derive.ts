/**
 * Pure helpers for the shared report-widget configuration editor (design D6/D7,
 * tasks.md 4.2/4.3). No Angular imports — unit-testable without the JIT compiler.
 *
 * The editor is parameterized by `ReportWidgetKind`, not by a subclass per widget:
 * the widget catalog dialog mounts a `Type<unknown>` resolved by
 * `AuroraWidgetConfigContract.editor()` (design D4), which carries no room for an
 * extra argument. A per-kind THIN WRAPPER component (`value-report-widget-editor
 * .component.ts` and its two siblings) is what each widget's `editor()` will
 * resolve to (task 4.12, out of this run's scope) — each one just fixes the
 * `kind` input of the shared editor. This file holds the kind-dispatch logic
 * that both the shared editor and its wrappers rely on.
 */
import type { FilterDescriptor, ReportColumnMeta, WidgetConfigValidation } from '@aurora';
import type {
  ReportWidgetFilters,
  SeriesChartType,
  SeriesWidgetMapping,
  TableWidgetMapping,
  ValueWidgetMapping,
} from './report-widget-config.types';
import {
  validateSeriesWidgetConfig,
  validateTableWidgetConfig,
  validateValueWidgetConfig,
} from './report-widget-config.validators';

/** Which of the three report widgets the shared editor is configuring right now. */
export type ReportWidgetKind = 'value' | 'series' | 'table';

type ConfigValidator = (config: unknown, context?: unknown) => WidgetConfigValidation;

const VALIDATOR_BY_KIND: Record<ReportWidgetKind, ConfigValidator> = {
  value: validateValueWidgetConfig,
  series: validateSeriesWidgetConfig,
  table: validateTableWidgetConfig,
};

/** Dispatches to the widget's own validator (group 3) — one function per kind, no adapter. */
export function validateDraftForKind(
  kind: ReportWidgetKind,
  config: unknown,
  context?: unknown,
): WidgetConfigValidation {
  return VALIDATOR_BY_KIND[kind](config, context);
}

/**
 * Filter descriptors the editor offers a period for (spec: "Filters are the cube's
 * declared date filters with relative periods"): declared `dateRange` descriptors
 * that allow the `within` operator. Never a fixed date, never an undeclared key.
 */
export function periodableFilterDescriptors(descriptors: FilterDescriptor[]): FilterDescriptor[] {
  return descriptors.filter((d) => d.widget === 'dateRange' && d.operators.includes('within'));
}

/** Columns eligible for a Series X axis, or Value/Table's column list: dimensions. */
export function dimensionColumns(columns: ReportColumnMeta[]): ReportColumnMeta[] {
  return columns.filter((c) => c.role === 'dimension');
}

/** Columns eligible for a Series Y axis: measures only. */
export function measureColumns(columns: ReportColumnMeta[]): ReportColumnMeta[] {
  return columns.filter((c) => c.role === 'measure');
}

/** Mutable draft mirror of the three mapping shapes, defaulted per kind (D7). */
export interface ReportWidgetMappingDraft {
  columns: string[];
  rowIndex: number;
  compare: boolean;
  x: string;
  y: string[];
  chartType: SeriesChartType;
  limit: number;
}

export function emptyMappingDraft(): ReportWidgetMappingDraft {
  return { columns: [], rowIndex: 0, compare: false, x: '', y: [], chartType: 'line', limit: 10 };
}

/** Narrows the mutable draft to the exact mapping shape the widget's config carries. */
export function mappingForKind(
  kind: ReportWidgetKind,
  draft: ReportWidgetMappingDraft,
): ValueWidgetMapping | SeriesWidgetMapping | TableWidgetMapping {
  switch (kind) {
    case 'value':
      return { columns: draft.columns, rowIndex: draft.rowIndex, compare: draft.compare };
    case 'series':
      return { x: draft.x, y: draft.y, chartType: draft.chartType };
    case 'table':
      return { columns: draft.columns, limit: draft.limit };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

/**
 * Seeds the mutable mapping draft from a possibly-stale stored `mapping` value
 * (the RECONFIGURE flow, design D4). Defensive: an unknown/malformed field is
 * left at its default rather than trusted — this is a pre-fill convenience for
 * the user, not the validation itself (the widget's own validator, run on
 * confirm, is what actually gates the save).
 */
export function seedMappingDraft(
  kind: ReportWidgetKind,
  mapping: unknown,
): ReportWidgetMappingDraft {
  const draft = emptyMappingDraft();
  if (!isRecord(mapping)) {
    return draft;
  }
  if (kind === 'value' || kind === 'table') {
    if (isStringArray(mapping['columns'])) {
      draft.columns = mapping['columns'];
    }
  }
  if (kind === 'value') {
    if (typeof mapping['rowIndex'] === 'number') {
      draft.rowIndex = mapping['rowIndex'];
    }
    if (typeof mapping['compare'] === 'boolean') {
      draft.compare = mapping['compare'];
    }
  }
  if (kind === 'series') {
    if (typeof mapping['x'] === 'string') {
      draft.x = mapping['x'];
    }
    if (isStringArray(mapping['y'])) {
      draft.y = mapping['y'];
    }
    if (mapping['chartType'] === 'line' || mapping['chartType'] === 'bar') {
      draft.chartType = mapping['chartType'];
    }
  }
  if (kind === 'table' && typeof mapping['limit'] === 'number') {
    draft.limit = mapping['limit'];
  }
  return draft;
}

/**
 * Prunes a mapping draft against the report's PROBED columns (design D7 phase 3,
 * reconfigure flow): a column the probe no longer returns must not stay silently
 * stuck in the draft with no control to remove it. Respects role — a Series `x`
 * must remain a DIMENSION key, its `y` entries MEASURE keys — so a column that
 * still exists but changed role is cleared/dropped exactly like a missing one.
 *
 * Called once the probe execution for the (possibly preloaded) report returns;
 * never before, since `columns` would otherwise be the still-empty initial value
 * and this would wipe every stored selection before the user gets a chance to see it.
 */
export function pruneMappingDraft(
  kind: ReportWidgetKind,
  draft: ReportWidgetMappingDraft,
  columns: ReportColumnMeta[],
): ReportWidgetMappingDraft {
  const dimensionKeys = new Set(dimensionColumns(columns).map((c) => c.key));
  const measureKeys = new Set(measureColumns(columns).map((c) => c.key));
  const anyKey = new Set(columns.map((c) => c.key));

  if (kind === 'value' || kind === 'table') {
    return { ...draft, columns: draft.columns.filter((key) => anyKey.has(key)) };
  }
  // kind === 'series'
  return {
    ...draft,
    x: dimensionKeys.has(draft.x) ? draft.x : '',
    y: draft.y.filter((key) => measureKeys.has(key)),
  };
}

/**
 * Prunes stored relative-period filters against the report's currently declared
 * periodable descriptors (design D7/D8, reconfigure flow): a filter key the cube
 * no longer declares as periodable (renamed, removed, or no longer a `dateRange`
 * `within` filter) must not stay stuck in the draft with no control to remove it.
 */
export function prunePeriodFilters(
  filters: ReportWidgetFilters,
  descriptors: FilterDescriptor[],
): ReportWidgetFilters {
  const periodableIds = new Set(periodableFilterDescriptors(descriptors).map((d) => d.id));
  const pruned: ReportWidgetFilters = {};
  for (const [key, value] of Object.entries(filters)) {
    if (periodableIds.has(key)) {
      pruned[key] = value;
    }
  }
  return pruned;
}
