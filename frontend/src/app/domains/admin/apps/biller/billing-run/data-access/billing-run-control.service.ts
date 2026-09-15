import { inject, Injector, runInInjectionContext, Service } from '@angular/core';
import {
  type BillerBillingRun,
  type BillerBillingRunError,
  type BillerBillingRunStage,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { type Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { getQuery as getBillingCyclesQuery } from '../../billing-cycle';
import { getQuery as getBillingRunErrorsQuery } from '../../billing-run-error';
import { getQuery as getBillingRunStagesQuery } from '../../billing-run-stage';
import {
  cancelBillingRunBillingRunMutation,
  findByIdQuery as findBillingRunByIdQuery,
  getQuery as getBillingRunsQuery,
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

  /**
   * Launches `period` (AAAAMM) for the cycle `cycleId` — the cycle master row's id, not its code:
   * the mutation writes it straight onto `BillerBillingRun.billingCycleId`. The backend refuses a
   * pair already billed or in flight.
   */
  launch(period: string, cycleId: string): Observable<BillerBillingRun | null> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate({
          mutation: launchBillingRunBillingRunMutation,
          variables: { period, cycle: cycleId },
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
   * The run that currently holds the reservation of `period` and `cycle` (its code), or null when
   * none does. At most one run holds a given pair at a time (the composite unique index over
   * `reservedPeriod`/`billingCycleId`, design D2/D3), so the pair resolves to zero or one run with
   * no guessing among the released attempts the history keeps. Filtered through the `billingCycle`
   * relation rather than an id, so the caller needs only the code the operator picked (design D8).
   */
  findReservingRun(period: string, cycle: string): Observable<BillerBillingRun | null> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query({
          query: getBillingRunsQuery,
          variables: {
            query: {
              where: {
                and: [{ billingCycle: { code: { eq: cycle } } }, { reservedPeriod: { eq: period } }],
              },
            },
          },
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => ((r.data?.objects ?? [])[0] ?? null) as BillerBillingRun | null),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  /**
   * The active billing cycles of the cycle master (design D8): never derived from the customer
   * master, and never includes a cycle whose `isActive` flag is off — the launch panel must not
   * offer one. Carries both the id the launch mutation needs and the code the operator reads.
   */
  getActiveCycles(): Observable<{ id: string; code: string }[]> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query({
          query: getBillingCyclesQuery,
          variables: { query: { where: { isActive: { eq: true } } } },
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) =>
            (r.data?.objects ?? [])
              .filter((cycle): cycle is NonNullable<typeof cycle> => cycle !== null)
              .map((cycle) => ({ id: cycle.id, code: cycle.code })),
          ),
          catchError((err) => throwError(() => err)),
        ),
    );
  }
}
