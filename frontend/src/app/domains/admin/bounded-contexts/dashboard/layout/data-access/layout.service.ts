import { inject, Injectable, Injector, runInInjectionContext } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { type Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { myLayoutQuery, saveMyLayoutMutation } from './layout.graphql';
import type { DashboardLayout, DashboardSaveMyLayoutInput } from './layout.types';

/**
 * Data-access service for the dashboard layout BC.
 *
 * Both endpoints are scoped to the authenticated principal — the backend resolves
 * `accountId` from the JWT `@CurrentAccount()`, so no account id is passed here.
 *
 * Contract (mirrors backend `dashboard-layout.graphql`):
 *  - `dashboardMyLayoutLayout` query → `DashboardLayout` (nullable: null on first visit).
 *  - `dashboardSaveMyLayoutLayout` mutation → `Boolean!`. It does NOT return the layout;
 *    the caller re-fetches `fetchMyLayout()` after a successful save to rehydrate state.
 *
 * Errors are NOT swallowed: a contract mismatch or server error propagates so the caller
 * (and any global GraphQL error handler) can surface it. Swallowing with `of(null)` was the
 * root cause that hid the broken operation names — never re-introduce it.
 */
@Injectable({ providedIn: 'root' })
export class LayoutService {
  private readonly injector = inject(Injector);
  private readonly apollo = inject(Apollo);

  /**
   * Fetch the current account's dashboard layout and all its items.
   * Resolves to `null` when the account has no layout yet (first visit) — that is a valid
   * empty state returned by the server, NOT an error. Transport/contract errors propagate.
   */
  fetchMyLayout(): Observable<DashboardLayout | null> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query<{ object: DashboardLayout | null }>({
          query: myLayoutQuery,
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((result) => result.data?.object ?? null),
          catchError((error) => {
            console.error('[LayoutService] fetchMyLayout failed', error);
            return throwError(() => error);
          }),
        ),
    );
  }

  /**
   * Upsert the layout for the current account and replace all its items.
   * Resolves to the server's `Boolean` result. On success the caller should re-fetch
   * `fetchMyLayout()` to rehydrate the local state with server-generated item ids.
   */
  saveMyLayout(payload: DashboardSaveMyLayoutInput): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ saved: boolean }>({
          mutation: saveMyLayoutMutation,
          variables: { payload },
        })
        .pipe(
          map((result) => result.data?.saved ?? false),
          catchError((error) => {
            console.error('[LayoutService] saveMyLayout failed', error);
            return throwError(() => error);
          }),
        ),
    );
  }
}
