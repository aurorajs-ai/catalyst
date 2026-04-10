import type { ExportColumn } from '../components/table-export.component';
import type { FilterableColumn } from '../components/table-filters.component';
import type { GridColumnDef } from '../types';

export function getFilterableColumns<T>(columns: GridColumnDef<T>[]): FilterableColumn[] {
  return columns
    .filter(
      (col): col is GridColumnDef<T> & { id: string; label: string } =>
        !!col.filterable && !!col.id && !!col.label,
    )
    .map((col) => ({ key: col.id, label: col.label }));
}

export function getExportColumns<T>(columns: GridColumnDef<T>[]): ExportColumn[] {
  return columns
    .filter(
      (col): col is GridColumnDef<T> & { id: string; label: string } =>
        !!col.exportable && !!col.id && !!col.label,
    )
    .map((col) => ({ key: col.id, label: col.label }));
}

export function getSearchableColumnIds<T>(columns: GridColumnDef<T>[]): string[] {
  return columns
    .filter((col): col is GridColumnDef<T> & { id: string } => !!col.searchable && !!col.id)
    .map((col) => col.id);
}
