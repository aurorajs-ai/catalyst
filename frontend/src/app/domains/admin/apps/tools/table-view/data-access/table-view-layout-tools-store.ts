// #region customizations — tools adapter for the DataTableLayoutStore port (add-server-side-table-views, D13).
// Bound through `blueprint/packages/tools.yaml` `frontend.bindings`, so the column layout of a list
// follows the account across browsers instead of staying in one `localStorage`.
import { Injectable, inject } from '@angular/core';
import type { TableId } from '@aurora/components';
import {
  DataTableLayoutStore,
  type ColumnLayout,
} from '@aurora/components/data-table/services/data-table-layout-store';
import { Apollo } from 'apollo-angular';
import { catchError, map, of, type Observable } from 'rxjs';
import {
  deleteOwnTableViewMutation,
  getVisibleTableViewQuery,
  saveDefaultColumnsTableViewMutation,
} from './table-view.graphql';

const SAVE_DEBOUNCE_MS = 500;

interface VisibleView {
  id: string;
  isDefault: boolean;
  state: { columns?: Partial<ColumnLayout> };
}

@Injectable()
export class TableViewLayoutToolsStore extends DataTableLayoutStore {
  private readonly apollo = inject(Apollo);
  private readonly pendingSaves = new Map<TableId, ReturnType<typeof setTimeout>>();

  load(tableId: TableId): Observable<ColumnLayout | null> {
    return this.visibleViews(tableId).pipe(
      map((views) => {
        const columns = views.find((view) => view.isDefault)?.state?.columns;
        if (!columns?.columnPinning || !columns.columnVisibility || !columns.columnOrder) {
          return null;
        }
        return columns as ColumnLayout;
      }),
      catchError((error: unknown) => {
        console.error('Could not load the saved column layout', error);
        return of(null);
      }),
    );
  }

  save(tableId: TableId, layout: ColumnLayout): void {
    clearTimeout(this.pendingSaves.get(tableId));
    this.pendingSaves.set(
      tableId,
      setTimeout(() => {
        this.pendingSaves.delete(tableId);
        this.apollo
          .mutate({
            mutation: saveDefaultColumnsTableViewMutation,
            variables: { payload: { tableId, columns: layout } },
          })
          .subscribe({
            error: (error: unknown) => console.error('Could not save the column layout', error),
          });
      }, SAVE_DEBOUNCE_MS),
    );
  }

  clear(tableId: TableId): void {
    clearTimeout(this.pendingSaves.get(tableId));
    this.pendingSaves.delete(tableId);

    this.visibleViews(tableId).subscribe({
      next: (views) => {
        const defaultView = views.find((view) => view.isDefault);
        if (!defaultView) return;

        this.apollo
          .mutate({ mutation: deleteOwnTableViewMutation, variables: { id: defaultView.id } })
          .subscribe({
            error: (error: unknown) => console.error('Could not clear the column layout', error),
          });
      },
      error: (error: unknown) => console.error('Could not clear the column layout', error),
    });
  }

  /** Always from the network: the default view changes under this store on every save and clear. */
  private visibleViews(tableId: TableId): Observable<VisibleView[]> {
    return this.apollo
      .query({
        query: getVisibleTableViewQuery,
        variables: { tableId },
        fetchPolicy: 'network-only',
      })
      .pipe(map((result) => (result.data?.toolsGetVisibleTableView ?? []) as VisibleView[]));
  }
}
// #endregion
