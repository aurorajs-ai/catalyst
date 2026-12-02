// #region customizations — tools adapter for the DataTableViewsStore port (add-table-views-manager, D1).
// Bound through `blueprint/packages/tools.yaml` `frontend.bindings`: the saved views of a list and the
// account's active view live on the server, so they follow the account across browsers.
import { Injectable, inject } from '@angular/core';
import type { TableId } from '@aurora/components';
// The declared alias, not the `@aurora/components` barrel: this adapter is bound at the app root,
// and a value import of the barrel puts every component in the initial bundle (+300 kB, T-463).
import {
  DataTableViewsStore,
  type SavedTableView,
  type TableViewState,
  type TableViewsSnapshot,
} from '@aurora/components/data-table/services/data-table-views-store';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import {
  createOwnTableViewMutation,
  deleteOwnTableViewMutation,
  getVisibleTableViewQuery,
  setActiveTableViewMutation,
  updateOwnTableViewMutation,
} from './table-view.graphql';

type CreateInput = Parameters<DataTableViewsStore['create']>[1];
type UpdateInput = Parameters<DataTableViewsStore['update']>[0];

interface ViewRow {
  id: string;
  name: string;
  isShared: boolean;
  tenantId?: string | null;
  ownerAccountId?: string | null;
  state: TableViewState;
}

function toSavedView(row: ViewRow): SavedTableView {
  return {
    id: row.id,
    name: row.name,
    isShared: row.isShared,
    tenantId: row.tenantId ?? null,
    ownerAccountId: row.ownerAccountId ?? null,
    state: row.state,
  };
}

@Injectable()
export class TableViewToolsStore extends DataTableViewsStore {
  readonly available = true;
  private readonly apollo = inject(Apollo);

  /**
   * The default row only holds the account's active-view pointer: it becomes `activeViewId` and
   * is never listed as a view.
   *
   * @rule BR-TOOLS-TABLE-VIEW-001
   */
  list(tableId: TableId): Observable<TableViewsSnapshot> {
    // Always from the network: the pointer and the shared views change under this store.
    return this.apollo
      .query({
        query: getVisibleTableViewQuery,
        variables: { tableId },
        fetchPolicy: 'network-only',
      })
      .pipe(
        map((result) => {
          const rows = (result.data?.toolsGetVisibleTableView ?? []) as Array<
            ViewRow & { isDefault: boolean; activeViewId?: string | null }
          >;
          return {
            views: rows.filter((row) => !row.isDefault).map(toSavedView),
            activeViewId: rows.find((row) => row.isDefault)?.activeViewId ?? null,
          };
        }),
      );
  }

  create(tableId: TableId, input: CreateInput): Observable<SavedTableView> {
    return this.apollo
      .mutate({
        mutation: createOwnTableViewMutation,
        variables: { payload: { tableId, ...input } },
      })
      .pipe(map((result) => toSavedView(result.data?.toolsCreateOwnTableView as ViewRow)));
  }

  update(input: UpdateInput): Observable<SavedTableView> {
    return this.apollo
      .mutate({ mutation: updateOwnTableViewMutation, variables: { payload: input } })
      .pipe(map((result) => toSavedView(result.data?.toolsUpdateOwnTableView as ViewRow)));
  }

  delete(id: string): Observable<void> {
    return this.apollo
      .mutate({ mutation: deleteOwnTableViewMutation, variables: { id } })
      .pipe(map(() => undefined));
  }

  setActive(tableId: TableId, viewId: string | null): void {
    this.apollo
      .mutate({ mutation: setActiveTableViewMutation, variables: { payload: { tableId, viewId } } })
      .subscribe({
        error: (error: unknown) => console.error('Could not record the active view', error),
      });
  }
}
// #endregion
