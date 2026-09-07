import { DestroyRef, inject, signal, type Signal } from '@angular/core';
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
 * Polls one run, its stage rows and its unresolved errors on a fixed interval.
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
  const loading = signal(false);
  const failed = signal(false);

  // Armed until there is nothing left to watch.
  let armed = true;
  let consecutiveFailures = 0;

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
    if (!state) return;

    if (TERMINAL_STATES.includes(state)) {
      armed = false;
      return;
    }

    if (state === BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS) {
      const inFlight = stages().some((stage) => (stage?.jobsPending ?? 0) > 0);
      armed = inFlight || errors().length === 0;
    }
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
        if (value) run.set(value);
        done(true);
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

    service.getUnresolvedErrors(id).subscribe({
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
