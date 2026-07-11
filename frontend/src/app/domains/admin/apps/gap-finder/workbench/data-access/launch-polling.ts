/**
 * Progress polling for the launch view's `PipelineStepper` (design D8): `timer(0, intervalMs)`
 * (immediate first fetch, then every `intervalMs`), stopping INCLUSIVELY once the run reaches a
 * terminal status (`DONE`/`FAILED` — the terminal snapshot itself is still emitted so the
 * consumer renders the final state), with a wall-clock-independent timeout guard (tick-counted,
 * not `Date.now()`-based, so it is deterministic under fake timers) that emits
 * `STUDY_RUN_POLL_TIMED_OUT` and stops polling — an honest "we gave up watching" state (design D8:
 * "guard de tiempo máximo (p.ej. 5 min) → estado error honesto"), never a silent hang.
 *
 * Deliberately does NOT swallow fetch errors — an error propagates to the subscriber like any
 * other Observable. The caller (the launch page) is responsible for `finalize()`-ing its own
 * loading signal around the subscription (reference `rxjs_finalize_for_loading` — `tap` only fires
 * on `next`, so a `loading.set(false)` there would hang on error).
 */
import { of, switchMap, takeWhile, timer, type Observable } from 'rxjs';
import { GapFinderStudyRunStatusEnum } from '@src/src/app/aurora.types';
import type { StudyRunSnapshot } from './launch.types';

export const POLL_INTERVAL_MS = 1500;
export const POLL_TIMEOUT_MS = 5 * 60 * 1000;

export const STUDY_RUN_POLL_TIMED_OUT = 'STUDY_RUN_POLL_TIMED_OUT' as const;

export type PolledStudyRun = StudyRunSnapshot | typeof STUDY_RUN_POLL_TIMED_OUT;

function isTerminal(value: PolledStudyRun): boolean {
  return (
    value === STUDY_RUN_POLL_TIMED_OUT ||
    value.status === GapFinderStudyRunStatusEnum.DONE ||
    value.status === GapFinderStudyRunStatusEnum.FAILED
  );
}

export function pollStudyRun(
  fetchRun: () => Observable<StudyRunSnapshot>,
  config: { intervalMs?: number; timeoutMs?: number } = {},
): Observable<PolledStudyRun> {
  const intervalMs = config.intervalMs ?? POLL_INTERVAL_MS;
  const timeoutMs = config.timeoutMs ?? POLL_TIMEOUT_MS;
  const maxTicks = Math.ceil(timeoutMs / intervalMs);

  return timer(0, intervalMs).pipe(
    switchMap((tick): Observable<PolledStudyRun> => {
      if (tick >= maxTicks) {
        return of(STUDY_RUN_POLL_TIMED_OUT as PolledStudyRun);
      }
      return fetchRun();
    }),
    takeWhile((value) => !isTerminal(value), true),
  );
}
