import { inject, Injector, runInInjectionContext, Service } from '@angular/core';
import {
  type BillerBillingPeriod,
  type BillerBillingRun,
  type BillerBillingRunError,
  type BillerBillingRunStage,
  type BillerCustomer,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { type Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { getQuery as getBillingPeriodsQuery } from '../../billing-period';
import { getQuery as getBillingRunErrorsQuery } from '../../billing-run-error';
import { getQuery as getBillingRunStagesQuery } from '../../billing-run-stage';
import { getQuery as getCustomersQuery } from '../../customer';
import { resolveDistinctCycles } from './billing-run.derive';
import {
  cancelBillingRunBillingRunMutation,
  findByIdQuery as findBillingRunByIdQuery,
  launchBillingRunBillingRunMutation,
  retryBillingRunCustomerBillingRunMutation,
} from './billing-run.graphql';

/**
 * The billing control plane's Apollo calls, in one module-local service.
 *
 * Why not a fetcher from `@aurora/modules/graphql`: every fetcher there is shaped for the generic
 * `payload` / `query` / `constraint` contract, and the three control-plane mutations take scalar
 * arguments (`period`/`cycle`, `runId`/`customerId`, `runId`). This is the escape hatch the
 * data-layer skill reserves for "neither a fetcher nor a composable fits". The reads go through the
 * same service so the polling composable has a single dependency to spy on.
 *
 * Every document is the module's own generated one — this file adds no GraphQL of its own.
 *
 * No method swallows an error: each re-throws so the caller's `catch` leaves presentation to
 * `GRAPHQL_ERROR_HANDLER`, exactly as `queue.service.ts` does.
 */
@Service()
export class BillingRunControlService {
  private readonly injector = inject(Injector);
  private readonly apollo = inject(Apollo);

  // ─── Control-plane mutations (scalar arguments) ───────────────────────────

  /** Launches `period` (AAAAMM) for `cycle`. The backend refuses a period already billed or in flight. */
  launch(period: string, cycle: string): Observable<BillerBillingRun | null> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate({
          mutation: launchBillingRunBillingRunMutation,
          variables: { period, cycle },
        })
        .pipe(
          map((r) => (r.data?.billerLaunchBillingRunBillingRun ?? null) as BillerBillingRun | null),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  /** Re-enqueues ONE customer of the run; no other error of the run is touched. */
  retryCustomer(runId: string, customerId: string): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate({
          mutation: retryBillingRunCustomerBillingRunMutation,
          variables: { runId, customerId },
        })
        .pipe(
          map((r) => r.data?.billerRetryBillingRunCustomerBillingRun ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  /** Deletes the month's billing physically and leaves the run CANCELLED in the history. */
  cancel(runId: string): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate({
          mutation: cancelBillingRunBillingRunMutation,
          variables: { runId },
        })
        .pipe(
          map((r) => r.data?.billerCancelBillingRunBillingRun ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  // ─── Panel reads ──────────────────────────────────────────────────────────

  findRun(id: string): Observable<BillerBillingRun | null> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query({
          query: findBillingRunByIdQuery,
          variables: { id },
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => (r.data?.object ?? null) as BillerBillingRun | null),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  getStages(runId: string): Observable<BillerBillingRunStage[]> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query({
          query: getBillingRunStagesQuery,
          variables: { query: { where: { billingRunId: { eq: runId } } } },
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => (r.data?.objects ?? []).filter(Boolean) as BillerBillingRunStage[]),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  /**
   * EVERY error of the run, resolved ones included: the detail panel is the only screen that shows
   * the resolved history, so filtering here would hide it for good. The caller separates them.
   */
  getErrors(runId: string): Observable<BillerBillingRunError[]> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query({
          query: getBillingRunErrorsQuery,
          variables: {
            query: {
              where: { billingRunId: { eq: runId } },
              // Explicit, because the DSL adds no default order: resolving an error UPDATEs its
              // row, which moves it inside the heap, and the 3s poll would then shuffle the list
              // under the operator for no reason they can see.
              order: [{ field: 'recordedAt', dir: 'desc' }],
              // The fragment selects the customer, but the resolver only resolves a relation the
              // statement asks for. Without this the row shows a dash and loses the
              // simulated-failure label with it.
              relations: { customer: true },
            },
          },
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => (r.data?.objects ?? []).filter(Boolean) as BillerBillingRunError[]),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  /**
   * The period registry row for `period`, or null. The registry holds at most one entry per period
   * (BR-BILLER-009) and carries the run that entry belongs to, so a period resolves to zero or one
   * run with no guessing among the cancelled attempts the history keeps.
   */
  findPeriodRegistry(period: string): Observable<BillerBillingPeriod | null> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query({
          query: getBillingPeriodsQuery,
          variables: { query: { where: { period: { eq: period } } } },
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => ((r.data?.objects ?? [])[0] ?? null) as BillerBillingPeriod | null),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  /**
   * The distinct billing cycles present in the customer master.
   *
   * Reads the customers and projects them through the module's pure `resolveDistinctCycles`. The
   * read is wider than the dropdown needs; the cheap alternative (a DSL `aggregation` with
   * `groupBy`) would need a hand-written document, because the generated `billerGetCustomers`
   * selection set asks for the full customer fragment and an aggregate row cannot populate its
   * non-nullable fields.
   */
  getCustomerCycles(): Observable<string[]> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query({
          query: getCustomersQuery,
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => resolveDistinctCycles((r.data?.objects ?? []) as (BillerCustomer | null)[])),
          catchError((err) => throwError(() => err)),
        ),
    );
  }
}
