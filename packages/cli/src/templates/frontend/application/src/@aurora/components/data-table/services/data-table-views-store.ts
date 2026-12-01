import type { Observable } from 'rxjs';
import type { TableId } from '../types';
import type { ColumnLayout } from './data-table-layout-store';

/** What a saved view holds: the filter and sort in their URL form, and the column layout. */
export interface TableViewState {
  filter?: string;
  sort?: string;
  columns?: ColumnLayout;
}

export interface SavedTableView {
  id: string;
  name: string;
  isShared: boolean;
  tenantId: string | null;
  ownerAccountId: string | null;
  state: TableViewState;
}

export interface TableViewsSnapshot {
  views: SavedTableView[];
  /** The view the account last chose for the list; `null` means «Vista predeterminada». */
  activeViewId: string | null;
}

/**
 * Port: the saved views of a list and the account's active view.
 *
 * The scaffold binds `NoDataTableViewsStore`; a package binds its own adapter through
 * `frontend.bindings` of its manifest (the last binding wins). The snapshot never contains the
 * account's default row: the adapter turns it into `activeViewId`.
 *
 * What does NOT belong here: search, page or page size. They live in the URL and a view never
 * carries them.
 */
export abstract class DataTableViewsStore {
  /** False: the application has no views; the manager is not rendered and `view` stays inert. */
  abstract readonly available: boolean;
  abstract list(tableId: TableId): Observable<TableViewsSnapshot>;
  abstract create(
    tableId: TableId,
    input: { name: string; isShared: boolean; tenantId: string | null; state: TableViewState },
  ): Observable<SavedTableView>;
  abstract update(input: {
    id: string;
    name: string;
    isShared?: boolean;
    tenantId?: string | null;
    state: TableViewState;
  }): Observable<SavedTableView>;
  abstract delete(id: string): Observable<void>;
  /** Fire-and-forget like `DataTableLayoutStore.save`: a failure is logged, never thrown. */
  abstract setActive(tableId: TableId, viewId: string | null): void;
}
