import { flexRenderComponent } from '@tanstack/angular-table';
import { BooleanCell } from '../../components/data-table/cells/boolean-cell.component';
import { ColumnAlign, type DataTableColumnDef } from '../../components/data-table/types';
import { resolveReportCellRenderer } from './report-cell-renderer.registry';
import type { ColumnDisplay, ReportColumnMeta } from './report-viewer.types';

const esESFormatter = new Intl.NumberFormat('es-ES');

/**
 * Returns a numeric cell function with tabular-nums styling.
 * Used by measure role and NUMBER columnType.
 * Alignment is delegated to the component via `colDef.align` — no text-right class here.
 */
function buildNumericCell(unit: string) {
  return (info: { getValue: () => unknown }): string => {
    const val = info.getValue();
    if (val === null || val === undefined) return '';
    const num = typeof val === 'number' ? val : Number(val);
    if (isNaN(num)) return String(val);
    const formatted = esESFormatter.format(num);
    const inner = unit ? `${formatted} ${unit}` : formatted;
    return `<span style="font-variant-numeric:tabular-nums">${inner}</span>`;
  };
}

/**
 * Whether the column renders through the numeric cell (vs. plain text) —
 * NUMBER columnType, else measure role, with BOOLEAN (either via columnType
 * or `meta.dataType`) always excluded. This is the SINGLE source of truth
 * for that decision: `buildCellFn` calls it directly for its own NUMBER/text
 * branch, and `buildReportColumns` also reads it to set the `numeric` flag
 * the CSV/XLS export generator (`generateExportCsv`) uses to decide unquoted
 * number formatting vs. the default quoted text.
 */
function isNumericColumn(meta: ReportColumnMeta, display: ColumnDisplay | undefined): boolean {
  if (display?.columnType !== undefined) {
    return display.columnType === 'NUMBER';
  }
  if (meta.dataType === 'BOOLEAN') {
    return false;
  }
  return meta.role !== 'dimension';
}

/**
 * Whether the column renders through the BOOLEAN cell — `display.columnType`
 * takes priority when present (ignoring `meta.dataType` entirely, same as
 * the rest of `buildCellFn`'s columnType-vs-role priority), else falls back
 * to `meta.dataType`.
 */
function isBooleanColumn(meta: ReportColumnMeta, display: ColumnDisplay | undefined): boolean {
  if (display?.columnType !== undefined) {
    return display.columnType === 'BOOLEAN';
  }
  return meta.dataType === 'BOOLEAN';
}

/**
 * Picks the `cell` function based on `display.cellRenderer`, `display.columnType`, and role.
 * Priority: registered cellRenderer > columnType > role fallback.
 *
 * D3 (design.md): functions live on the frontend only; the backend sends a serializable key.
 * D4 (design.md): unregistered cellRenderer → graceful fallback, never throw.
 * D5 (design.md): absent display → current role-based rendering unchanged.
 *
 * Alignment is no longer carried in the cell HTML — it is delegated to the component via
 * `colDef.align`. The `isRightAligned` flag only drives `colDef.align` assignment.
 */
function buildCellFn(meta: ReportColumnMeta, display: ColumnDisplay | undefined, unit: string) {
  // 1. Try cellRenderer registry (D4)
  if (display?.cellRenderer) {
    const registryFn = resolveReportCellRenderer(display.cellRenderer);
    if (registryFn) {
      return registryFn;
    }
    // Unregistered — fall through to columnType/role (D4: graceful degradation)
  }

  // 2. BOOLEAN — its own renderer, independent of the NUMBER/text decision below.
  if (isBooleanColumn(meta, display)) {
    return () => flexRenderComponent(BooleanCell, { inputs: {} });
  }

  // 3. NUMBER vs. text — isNumericColumn is the single source of truth (also drives the
  // `numeric` flag the CSV/XLS export generator reads; see its doc comment).
  if (isNumericColumn(meta, display)) {
    return buildNumericCell(unit);
  }

  // DATE/TIMESTAMP/STRING/ENUM/unknown/dimension: plain text cell (alignment via colDef.align)
  return (info: { getValue: () => unknown }): string => {
    const val = info.getValue();
    if (val === null || val === undefined) return '';
    return String(val);
  };
}

/**
 * Maps an array of `ReportColumnMeta` descriptors to `DataTableColumnDef[]`.
 *
 * Rules (spec T10 + D1–D5):
 *  - Dimensions come first, measures last (regardless of input order).
 *  - Dimension cells: left-aligned, plain text (by default).
 *  - Measure cells: right-aligned, es-ES locale number formatting + optional unit suffix,
 *    tabular-nums font variant.
 *  - Boolean cells: use `BooleanCell` flex-render component.
 *  - All columns are sortable and exportable (unless overridden via display).
 *  - When `display` is present, data hints (size, minSize, sortable, filterable, exportable,
 *    searchable, align) override the role-based defaults (D3).
 *  - `display.columnType` drives cell renderer selection; `display.cellRenderer` takes
 *    priority via the registry with graceful fallback (D4).
 *  - Absent `display` → identical output to before (D5 backward compat).
 *
 * Alignment is delegated to the component via `colDef.align` — `data-table.component.ts`
 * reads it to add `text-right` to both the `<th>` header and the inner cell `<div>`.
 * Cell functions no longer carry alignment markup; `meta.headerAlign` is no longer set.
 */
export function buildReportColumns(
  columnMetas: ReportColumnMeta[],
): DataTableColumnDef<unknown[]>[] {
  const dimensions = columnMetas.filter((m) => m.role === 'dimension');
  const measures = columnMetas.filter((m) => m.role === 'measure');
  const ordered = [...dimensions, ...measures];

  return ordered.map((meta, index) => {
    // The accessorKey is the array index (rows are unknown[][]).
    // We also need to find the index in the original ordered array to know the column index.
    const colIndex = columnMetas.indexOf(meta);
    const resolvedIndex = colIndex >= 0 ? colIndex : index;

    const isDimension = meta.role === 'dimension';
    const display = meta.display;

    // Header label: display.label takes priority, then meta.label, then meta.key as the
    // final fallback. display.label is the primary authoring location (moved from top-level).
    const label = display?.label ?? meta.label ?? meta.key;

    // ── Alignment ──────────────────────────────────────────────────────────
    // Priority: explicit display.align > columnType default > role default.
    // - display.align is the highest-priority override.
    // - NUMBER columnType implies right-alignment (numeric convention) regardless of role.
    // - Role default: measure = right, dimension = left.
    // Alignment is delegated to the component via colDef.align — no markup in cell HTML.
    const isRightAligned =
      display?.align !== undefined
        ? display.align === 'right'
        : display?.columnType === 'NUMBER'
          ? true
          : !isDimension;

    const align: ColumnAlign | undefined = isRightAligned ? ColumnAlign.RIGHT : undefined;

    // ── Size defaults ──────────────────────────────────────────────────────
    // display.size / display.minSize override role defaults.
    const size = display?.size ?? (isDimension ? 200 : 160);
    const minSize = display?.minSize ?? (isDimension ? 160 : 120);

    // ── Toggles ────────────────────────────────────────────────────────────
    // display overrides role default (true) when declared.
    const sortable = display?.sortable ?? true;
    // DataTableColumnDef has no default filterable — leave undefined unless set.
    const filterable = display?.filterable ?? undefined;
    const exportable = display?.exportable ?? true;
    // searchable: apply only when explicitly declared (no role-based default — not all report
    // columns should participate in search by default).
    const searchable = display?.searchable;

    const unit = meta.unit ?? '';

    const cell = buildCellFn(meta, display, unit);
    const numeric = isNumericColumn(meta, display);

    // Conditional fields are assembled via spread so readonly declarations are respected.
    // Each field is included only when it was being set before; absent === left as undefined.
    return {
      id: meta.key,
      accessorKey: meta.key as never,
      accessorFn: (row: unknown[]) => row[resolvedIndex],
      label: () => label,
      sortable,
      exportable,
      size,
      minSize,
      meta: {
        role: meta.role,
      },
      // align: only set when right-aligned (left is the default, no class needed)
      ...(align !== undefined ? { align } : {}),
      // filterable: only set when explicitly declared in display
      ...(filterable !== undefined ? { filterable } : {}),
      // searchable: only set when explicitly declared in display
      ...(searchable !== undefined ? { searchable } : {}),
      // numeric: only set when true — feeds the CSV/XLS export generator (T-196)
      ...(numeric ? { numeric } : {}),
      cell,
    };
  });
}
