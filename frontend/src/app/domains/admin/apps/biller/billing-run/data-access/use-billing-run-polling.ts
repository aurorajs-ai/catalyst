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

  // Armed until the run reaches a state it cannot advance from. `resumed` records that an operator
  // retried a customer, which is the only thing that moves a COMPLETED_WITH_ERRORS run: before a
  // retry that state is at rest, after one it is in flight again.
  let armed = true;
  let resumed = false;
  let consecutiveFailures = 0;

  function applyState(state: BillerBillingRunStateEnum): void {
    if (TERMINAL_STATES.includes(state)) {
      armed = false;
      resumed = false;
      return;
    }

    if (state === BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS) {
      // A restart buys exactly ONE reading of this state and no more. The retry's worker has not
      // necessarily moved the run by the time `restart()` reads it, so believing the first reading
      // would disarm the poll before the retry could show. Believing every reading is worse: a run
      // that settles BACK here is at rest again, and polling it costs three requests every three
      // seconds for as long as the screen stays open.
      if (resumed) {
        resumed = false;
        return;
      }
      armed = false;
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
      }
    };

    service.findRun(id).subscribe({
      next: (value) => {
        // A failed read must NOT blank the screen, so the snapshot is only replaced on success.
        if (value) {
          run.set(value);
          applyState(value.state);
        }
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
    resumed = true;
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
