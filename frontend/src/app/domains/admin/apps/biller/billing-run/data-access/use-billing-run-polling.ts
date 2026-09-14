import { computed, DestroyRef, inject, signal, type Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  BillerBillingRunStateEnum,
  type BillerBillingRun,
  type BillerBillingRunError,
  type BillerBillingRunStage,
} from '@src/src/app/aurora.types';
import { interval } from 'rxjs';
import { BillingRunControlService } from './billing-run-control.service';

export const BILLING_RUN_POLLING_INTERVAL_MS = 3_000;

/**
 * Consecutive failed ticks tolerated before the poll gives up and asks the operator to restart it.
 *
 * Not defensive decoration: `skipGlobalErrors` in the Apollo error link filters by RFC 6749 error
 * code, so it cannot suppress a generic read failure — an unbounded poll against a downed API would
 * emit a toast every three seconds forever. Three is the smallest budget that rides out one blip.
 */
export const BILLING_RUN_POLLING_FAILURE_BUDGET = 3;

/**
 * How many ticks the poll waits for a run to leave `COMPLETED_WITH_ERRORS` once nothing is pending
 * and no unresolved error is left. Bounded on purpose: the rollup that closes the run is one write
 * away, but it is not in the same transaction as the write that resolved the error, so a run can
 * be left in that pair for good — and polling it for the rest of the visit is the failure mode this
 * whole rule exists to prevent.
 */
export const BILLING_RUN_CLOSING_GRACE_TICKS = 2;

/** States a run can no longer advance from, whatever the operator does (a deletion navigates away). */
const TERMINAL_STATES: readonly BillerBillingRunStateEnum[] = [
  BillerBillingRunStateEnum.COMPLETED,
  BillerBillingRunStateEnum.FAILED,
  BillerBillingRunStateEnum.CANCELLED,
];

export interface BillingRunPollingState {
  run: Signal<BillerBillingRun | null>;
  stages: Signal<BillerBillingRunStage[]>;
  errors: Signal<BillerBillingRunError[]>;
  loading: Signal<boolean>;
  /** True once the poll gave up after {@link BILLING_RUN_POLLING_FAILURE_BUDGET} failed ticks. */
  failed: Signal<boolean>;
  /** Reads once, now, without touching whether the poll is armed. */
  refresh: () => void;
  /** Re-arms a poll that went idle (COMPLETED_WITH_ERRORS) or gave up, and reads immediately. */
  restart: () => void;
}

/**
 * Polls one run, its stage rows and its errors — resolved ones included — on a fixed interval.
 *
 * The poll cannot outlive the screen, and that is structural rather than conventional: the only
 * subscription is closed over `takeUntilDestroyed(destroyRef)`, and the sole DOM listener is
 * removed in `destroyRef.onDestroy`. Nothing else here can issue a request after the component goes.
 *
 * Each tick issues THREE separate requests. The panel introduces no request batching — it is
 * mutually exclusive with the upload link and per-operation auth in this project.
 *
 * Must be called inside an Angular injection context (a component constructor or field initializer).
 *
 * @param runId - the run to watch; returning `null` (a detail screen in `new` mode) issues nothing.
 */
export function useBillingRunPolling(
  runId: () => string | null | undefined,
): BillingRunPollingState {
  const service = inject(BillingRunControlService);
  const destroyRef = inject(DestroyRef);

  const run = signal<BillerBillingRun | null>(null);
  const stages = signal<BillerBillingRunStage[]>([]);
  const errors = signal<BillerBillingRunError[]>([]);

  /**
   * The read carries the run's resolved errors too, because the detail panel is the only screen
   * that shows them. "At rest" still means an error nobody has resolved yet, so the rule below
   * reads THIS and never `errors()` — a run whose errors are all resolved is a run the rollup is
   * about to move, not one to stop reading.
   */
  const unresolvedErrors = computed(() => errors().filter((error) => !error.isResolved));
  const loading = signal(false);
  const failed = signal(false);

  // Armed until there is nothing left to watch.
  let armed = true;
  let consecutiveFailures = 0;
  let closingTicks = 0;

  /**
   * Decides, from the tick that has just landed WHOLE, whether the next one is worth a request.
   *
   * The run state alone cannot answer this for `COMPLETED_WITH_ERRORS`. That is the one state a run
   * cannot leave on its own, so at first sight it means "at rest" — but it is ALSO the state a run
   * sits in while a retried customer is being re-processed: the retry handler never writes the run
   * state, because the run keeps that state while any customer is still unresolved. Believing the
   * state would freeze the screen mid-retry, and the operator has no way to ask again.
   *
   * The counters this tick already carries do answer it, on two grounds. A pending job anywhere is
   * work in flight: enqueuing a retry moves one CUSTOMER job from failed to pending and commits
   * that before the mutation returns. And a run in this state with NO unresolved error left is a
   * run the rollup is about to move out of it — measured against the running engine, a retry can
   * land before the restart's own read, and resting there would leave the screen showing a state
   * the run has already left, with the resolved error still on it.
   *
   * So the run is at rest here only when nothing is pending AND an unresolved error remains, which
   * is precisely the case an operator has to act on.
   */
  function applyProgress(): void {
    const state = run()?.state;
    if (state !== BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS) return;

    if (stages().some((stage) => (stage?.jobsPending ?? 0) > 0)) {
      closingTicks = 0;
      armed = true;
      return;
    }

    if (unresolvedErrors().length === 0) {
      // The close is ONE write away, and it is not in the same transaction as the write that
      // resolved the error. So wait for it — but only for a bounded moment: if it never lands, the
      // run sits in this state for good, and polling it for the rest of the visit would be the
      // very thing this rule exists to prevent.
      closingTicks += 1;
      armed = closingTicks <= BILLING_RUN_CLOSING_GRACE_TICKS;
      return;
    }

    closingTicks = 0;
    armed = false;
  }

  function settle(ok: boolean): void {
    if (ok) {
      consecutiveFailures = 0;
      return;
    }

    consecutiveFailures += 1;
    if (consecutiveFailures >= BILLING_RUN_POLLING_FAILURE_BUDGET) {
      armed = false;
      failed.set(true);
    }
  }

  function doFetch(): void {
    const id = runId();
    if (!id) return;

    loading.set(true);
    // One tick, three independent reads. A tick counts as failed when ANY of the three errors, and
    // clears the streak only when all three succeed.
    let settled = 0;
    let ok = true;
    const done = (succeeded: boolean) => {
      ok &&= succeeded;
      settled += 1;
      if (settled === 3) {
        loading.set(false);
        settle(ok);
        // Only now: the decision reads the run AND its stages, and a half-landed tick would
        // weigh this tick's state against the previous tick's counters.
        if (ok) applyProgress();
      }
    };

    service.findRun(id).subscribe({
      next: (value) => {
        // A failed read must NOT blank the screen, so the snapshot is only replaced on success.
        if (value) {
          run.set(value);
          // From this read ALONE: a terminal run cannot move again, and waiting for the whole tick
          // would keep it alive whenever a sibling read fails — burning the failure budget and
          // raising the unreadable-progress banner on a run that read perfectly.
          if (TERMINAL_STATES.includes(value.state)) armed = false;
        }
        // With `errorPolicy: 'all'` a GraphQL error arrives here as `null`, not through `error`, so
        // an empty read must spend the failure budget exactly like a network error.
        done(value !== null);
      },
      error: () => done(false),
    });

    service.getStages(id).subscribe({
      next: (value) => {
        stages.set(value);
        done(true);
      },
      error: () => done(false),
    });

    service.getErrors(id).subscribe({
      next: (value) => {
        errors.set(value);
        done(true);
      },
      error: () => done(false),
    });
  }

  function restart(): void {
    consecutiveFailures = 0;
    failed.set(false);
    closingTicks = 0;
    armed = true;
    doFetch();
  }

  const onVisibility = () => {
    if (!document.hidden && armed) doFetch();
  };
  document.addEventListener('visibilitychange', onVisibility);
  destroyRef.onDestroy(() => document.removeEventListener('visibilitychange', onVisibility));

  interval(BILLING_RUN_POLLING_INTERVAL_MS)
    .pipe(takeUntilDestroyed(destroyRef))
    .subscribe(() => {
      if (armed && !document.hidden) doFetch();
    });

  doFetch();

  return { run, stages, errors, loading, failed, refresh: doFetch, restart };
}
