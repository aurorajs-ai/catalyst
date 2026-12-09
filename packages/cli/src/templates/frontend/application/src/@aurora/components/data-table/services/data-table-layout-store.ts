import type { Observable } from 'rxjs';
import type { TableId } from '../types';

/** What `au-column-toggle` persists: visibility, order and pinning of the columns of one list. */
export interface ColumnLayout {
  columnPinning: { left?: string[]; right?: string[] };
  columnVisibility: Record<string, boolean>;
  columnOrder: string[];
}

/**
 * Port: where the column layout of a list is kept between visits.
 *
 * The scaffold binds `SessionStorageDataTableLayoutStore` (the layout lasts for the browser tab
 * session; only the active view travels across sessions); an application may bind its own through
 * `frontend.bindings` of its manifest (the last binding wins, Angular resolves a token to its last
 * provider). `load` may emit late (a remote store): the toggle applies the layout when it arrives.
 * No method throws: a store that cannot read answers `null`, one that cannot write drops the write.
 *
 * What does NOT belong here: the filter, the sort or the page of a list. They live in the URL.
 */
export abstract class DataTableLayoutStore {
  abstract load(tableId: TableId): Observable<ColumnLayout | null>;
  abstract save(tableId: TableId, layout: ColumnLayout): void;
  abstract clear(tableId: TableId): void;
}
