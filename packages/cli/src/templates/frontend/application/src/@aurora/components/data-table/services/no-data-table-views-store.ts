import { Injectable } from '@angular/core';
import { of, throwError, type Observable } from 'rxjs';
import type { TableId } from '../types';
import {
  DataTableViewsStore,
  type SavedTableView,
  type TableViewsSnapshot,
} from './data-table-views-store';

type CreateInput = Parameters<DataTableViewsStore['create']>[1];
type UpdateInput = Parameters<DataTableViewsStore['update']>[0];

const MISSING_BINDING =
  'DataTableViewsStore: no views adapter is bound. Install the `tools` package, which binds one.';

/**
 * Scaffold default of `DataTableViewsStore`: an application without `tools` has no views, so the
 * manager does not render. The write methods are unreachable through the UI; reaching them is a
 * wiring bug that must be visible, so they error instead of absorbing the call.
 */
@Injectable()
export class NoDataTableViewsStore extends DataTableViewsStore {
  readonly available = false;

  list(_tableId: TableId): Observable<TableViewsSnapshot> {
    return of({ views: [], activeViewId: null });
  }

  create(_tableId: TableId, _input: CreateInput): Observable<SavedTableView> {
    return throwError(() => new Error(MISSING_BINDING));
  }

  update(_input: UpdateInput): Observable<SavedTableView> {
    return throwError(() => new Error(MISSING_BINDING));
  }

  delete(_id: string): Observable<void> {
    return throwError(() => new Error(MISSING_BINDING));
  }

  setActive(_tableId: TableId, _viewId: string | null): void {
    // No-op: there is nowhere to record it.
  }
}
