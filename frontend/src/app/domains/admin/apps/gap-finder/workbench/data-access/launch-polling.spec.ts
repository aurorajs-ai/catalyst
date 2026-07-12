import { of, throwError } from 'rxjs';
import { pollStudyRun, STUDY_RUN_POLL_TIMED_OUT } from './launch-polling';
import type { StudyRunSnapshot } from './launch.types';

function snapshot(overrides: Partial<StudyRunSnapshot>): StudyRunSnapshot {
  return { status: 'QUEUED' as never, currentStep: null, studyId: null, error: null, ...overrides };
}

describe('pollStudyRun', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('polls immediately (tick 0) and then every intervalMs', () => {
    const fetchRun = vi.fn().mockReturnValue(of(snapshot({ status: 'RUNNING' as never })));
    const emissions: unknown[] = [];

    pollStudyRun(fetchRun, { intervalMs: 1000, timeoutMs: 10_000 }).subscribe((value) =>
      emissions.push(value),
    );
    vi.advanceTimersByTime(0); // rxjs `timer` schedules tick 0 via the async scheduler

    expect(fetchRun).toHaveBeenCalledTimes(1); // tick 0, immediate

    vi.advanceTimersByTime(1000);
    expect(fetchRun).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(1000);
    expect(fetchRun).toHaveBeenCalledTimes(3);
  });

  it('stops polling once the run reaches DONE (inclusive — the DONE snapshot is emitted)', () => {
    const fetchRun = vi
      .fn()
      .mockReturnValueOnce(of(snapshot({ status: 'RUNNING' as never })))
      .mockReturnValueOnce(of(snapshot({ status: 'DONE' as never, studyId: 's1' })));
    const emissions: unknown[] = [];

    pollStudyRun(fetchRun, { intervalMs: 1000, timeoutMs: 10_000 }).subscribe((value) =>
      emissions.push(value),
    );

    vi.advanceTimersByTime(1000);
    vi.advanceTimersByTime(1000); // would trigger a 3rd fetch if polling didn't stop

    expect(fetchRun).toHaveBeenCalledTimes(2);
    expect(emissions).toHaveLength(2);
    expect((emissions[1] as StudyRunSnapshot).status).toBe('DONE');
  });

  it('stops polling once the run reaches FAILED (inclusive — the FAILED snapshot is emitted)', () => {
    const fetchRun = vi
      .fn()
      .mockReturnValueOnce(of(snapshot({ status: 'RUNNING' as never })))
      .mockReturnValueOnce(of(snapshot({ status: 'FAILED' as never, error: 'boom' })));
    const emissions: unknown[] = [];

    pollStudyRun(fetchRun, { intervalMs: 1000, timeoutMs: 10_000 }).subscribe((value) =>
      emissions.push(value),
    );

    vi.advanceTimersByTime(1000);
    vi.advanceTimersByTime(1000);

    expect(fetchRun).toHaveBeenCalledTimes(2);
    expect(emissions).toHaveLength(2);
    expect((emissions[1] as StudyRunSnapshot).status).toBe('FAILED');
  });

  it('emits STUDY_RUN_POLL_TIMED_OUT once the timeout guard is exceeded, then stops', () => {
    const fetchRun = vi.fn().mockReturnValue(of(snapshot({ status: 'RUNNING' as never })));
    const emissions: unknown[] = [];

    pollStudyRun(fetchRun, { intervalMs: 1000, timeoutMs: 3000 }).subscribe((value) =>
      emissions.push(value),
    );

    // ticks: 0 (fetch 1), 1000 (fetch 2), 2000 (fetch 3), 3000 (tick index 3 >= maxTicks -> timeout)
    vi.advanceTimersByTime(1000);
    vi.advanceTimersByTime(1000);
    vi.advanceTimersByTime(1000);

    expect(emissions[emissions.length - 1]).toBe(STUDY_RUN_POLL_TIMED_OUT);
    const callsBeforeTimeout = fetchRun.mock.calls.length;

    vi.advanceTimersByTime(1000); // must NOT trigger another fetch — polling already stopped
    expect(fetchRun).toHaveBeenCalledTimes(callsBeforeTimeout);
  });

  it('does not hang the loading flag when a fetch errors — propagates the error to the subscriber (finalize contract owned by the caller)', () => {
    const fetchRun = vi.fn().mockReturnValue(throwError(() => new Error('network down')));
    let caughtError: unknown;
    let completed = false;

    pollStudyRun(fetchRun, { intervalMs: 1000, timeoutMs: 10_000 }).subscribe({
      error: (error: unknown) => {
        caughtError = error;
      },
      complete: () => {
        completed = true;
      },
    });
    vi.advanceTimersByTime(0); // rxjs `timer` schedules tick 0 via the async scheduler

    expect(caughtError).toBeInstanceOf(Error);
    expect(completed).toBe(false);
  });
});
