import type { ColumnLayout } from '../services/data-table-layout-store';
import type { TableViewState } from '../services/data-table-views-store';
import type { FilterTree } from '../types';
import { decodeFilterParam, encodeFilterTree } from './filter-tree-codec';
import type { WorkingStateParams } from './parse-working-state';

/**
 * What a view saves: the filter and sort of the serialized working state and the column layout.
 * Search, page and page size never belong to a view.
 */
export function buildViewState(params: WorkingStateParams, layout: ColumnLayout): TableViewState {
  return {
    ...(params.filter === undefined ? {} : { filter: params.filter }),
    ...(params.sort === undefined ? {} : { sort: params.sort }),
    columns: layout,
  };
}

/** The canonical URL form of a stored filter, or `null` when it cannot be decoded. */
function canonicalFilter(raw: string): string | null {
  const decoded = decodeFilterParam(raw);
  return decoded.ok ? encodeFilterTree(decoded.json as FilterTree) : null;
}

/**
 * Visibility keys are sorted and `true` entries dropped: a column is visible by default, so
 * `{ x: true }` and `{}` are the same layout, whatever the key order.
 */
function serializeLayout(layout: ColumnLayout): string {
  const visibility = Object.fromEntries(
    Object.entries(layout.columnVisibility)
      .filter(([, visible]) => visible === false)
      .sort(([a], [b]) => a.localeCompare(b)),
  );
  return JSON.stringify([layout.columnPinning, visibility, layout.columnOrder]);
}

/**
 * Whether the list differs from its reference: the active view's state, or for «Vista
 * predeterminada» `{ columns: declaredLayout }`. Search, page, size and `view` never count; columns
 * count only when the reference has them (a view saved without columns leaves them alone).
 */
export function isViewModified(
  params: WorkingStateParams,
  layout: ColumnLayout,
  reference: TableViewState,
): boolean {
  const referenceFilter =
    reference.filter === undefined ? undefined : canonicalFilter(reference.filter);
  // An undecodable stored filter can never be reproduced by the list: it reads as modified.
  if (referenceFilter === null) return true;
  if (referenceFilter !== params.filter) return true;
  if (reference.sort !== params.sort) return true;
  return (
    reference.columns !== undefined &&
    serializeLayout(reference.columns) !== serializeLayout(layout)
  );
}
