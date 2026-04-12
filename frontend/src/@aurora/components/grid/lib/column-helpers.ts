import { flexRenderComponent } from '@tanstack/angular-table';
import { SortButtonComponent } from '../components/sort-button.component';
import type { ExportColumn } from '../components/table-export.component';
import type { FilterableColumn } from '../components/table-filters.component';
import type { GridColumnDef } from '../types';

/**
 * Resolves a label that can be either a static string or a function returning a string.
 */
export function resolveLabel(label: string | (() => string)): string {
  return typeof label === 'function' ? label() : label;
}

/**
 * Adds default SortButton headers to columns with `sortable: true`, a `label`, and no
 * explicit `header`. Called internally by `useDataTable`.
 */
export function applySortHeaders<T>(columns: GridColumnDef<T>[]): GridColumnDef<T>[] {
  return columns.map((col) => {
    if (col.header || !col.sortable || !col.label) return col;
    const labelFn = typeof col.label === 'function' ? col.label : () => col.label as string;
    return Object.assign({}, col, {
      header: () =>
        flexRenderComponent(SortButtonComponent, {
          inputs: { label: labelFn() },
        }),
    });
  });
}

export function getFilterableColumns<T>(columns: GridColumnDef<T>[]): FilterableColumn[] {
  return columns
    .filter(
      (col): col is GridColumnDef<T> & { id: string; label: string | (() => string) } =>
        !!col.filterable && !!col.id && !!col.label,
    )
    .map((col) => ({ key: col.id, label: resolveLabel(col.label) }));
}

export function getExportColumns<T>(columns: GridColumnDef<T>[]): ExportColumn[] {
  return columns
    .filter(
      (col): col is GridColumnDef<T> & { id: string; label: string | (() => string) } =>
        !!col.exportable && !!col.id && !!col.label,
    )
    .map((col) => ({ key: col.id, label: resolveLabel(col.label) }));
}

export function getSearchableColumnIds<T>(columns: GridColumnDef<T>[]): string[] {
  return columns
    .filter((col): col is GridColumnDef<T> & { id: string } => !!col.searchable && !!col.id)
    .map((col) => col.id);
}

/**
 * Translates column labels using a translation function.
 * Use inside `*transloco="let t"` blocks to make labels reactive to language changes.
 *
 * @example
 * ```html
 * <au-table-filters [columns]="translateColumns(filterableColumns, t)" />
 * ```
 */
export function translateColumns<T extends { key: string; label: string }>(
  columns: T[],
  t: (key: string) => string,
): T[] {
  return columns.map((col) => ({ ...col, label: t(col.label) }));
}
