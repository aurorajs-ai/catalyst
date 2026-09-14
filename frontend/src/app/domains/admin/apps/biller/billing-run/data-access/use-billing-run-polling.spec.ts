import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import {
  BillerBillingRunStageStageEnum as Stage,
  BillerBillingRunStateEnum as State,
  type BillerBillingRun,
  type BillerBillingRunError,
  type BillerBillingRunStage,
} from '@src/src/app/aurora.types';
import { of, throwError, type Observable } from 'rxjs';
import { BillingRunControlService } from './billing-run-control.service';
import {
  BILLING_RUN_CLOSING_GRACE_TICKS,
  BILLING_RUN_POLLING_FAILURE_BUDGET,
  BILLING_RUN_POLLING_INTERVAL_MS,
  useBillingRunPolling,
  type BillingRunPollingState,
} from './use-billing-run-polling';

function makeRun(state: State): BillerBillingRun {
  return { __typename: 'BillerBillingRun', id: 'run-1', state } as BillerBillingRun;
}

function makeStage(overrides: Partial<BillerBillingRunStage> = {}): BillerBillingRunStage {
  return {
    __typename: 'BillerBillingRunStage',
    id: 'stage-1',
    stage: Stage.CUSTOMER,
    jobsTotal: 7,
    jobsCompleted: 5,
    jobsFailed: 1,
    jobsPending: 1,
    ...overrides,
  } as BillerBillingRunStage;
}

/** A CUSTOMER stage with nothing in flight: the shape of a run that is genuinely at rest. */
function settledStage(): BillerBillingRunStage {
  return makeStage({ jobsFailed: 1, jobsPending: 0 });
}

function makeError(overrides: Partial<BillerBillingRunError> = {}): BillerBillingRunError {
  return {
    __typename: 'BillerBillingRunError',
    id: 'err-1',
    customerId: 'customer-1',
    attempts: 3,
    error: 'SimulatedFailureError',
    isResolved: false,
    ...overrides,
  } as BillerBillingRunError;
}

/** Stub of the module's Apollo service — no module mocking, the runner has `isolate: false`. */
function makeService() {
  return {
    // typed like the real service: a read that carries a GraphQL error emits null
    findRun: vi.fn((): Observable<BillerBillingRun | null> => of(makeRun(State.IN_PROGRESS))),
    getStages: vi.fn(() => of([makeStage()])),
    getErrors: vi.fn(() => of([makeError()])),
  };
}

type ServiceStub = ReturnType<typeof makeService>;

@Component({ template: '' })
class PollingHost {
  readonly polling: BillingRunPollingState = useBillingRunPolling(() => 'run-1');
}

describe('useBillingRunPolling', () => {
  let service: ServiceStub;
  let fixture: ComponentFixture<PollingHost>;
  let hidden: ReturnType<typeof vi.spyOn> | null;

  function mount(): BillingRunPollingState {
    TestBed.configureTestingModule({
      imports: [PollingHost],
      providers: [{ provide: BillingRunControlService, useValue: service }],
    });
    fixture = TestBed.createComponent(PollingHost);
    fixture.detectChanges();
    return fixture.componentInstance.polling;
  }

  function tick(times = 1): void {
    for (let i = 0; i < times; i++) {
      vi.advanceTimersByTime(BILLING_RUN_POLLING_INTERVAL_MS);
    }
  }

  function hide(value: boolean): void {
    hidden?.mockRestore();
    hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(value);
  }

  beforeEach(() => {
    vi.useFakeTimers();
    service = makeService();
    hidden = null;
  });

  afterEach(() => {
    hidden?.mockRestore();
    hidden = null;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('loads the run, its stages and its errors as three separate requests, never batched', () => {
    const polling = mount();

    expect(service.findRun).toHaveBeenCalledTimes(1);
    expect(service.getStages).toHaveBeenCalledTimes(1);
    expect(service.getErrors).toHaveBeenCalledTimes(1);
    expect(service.findRun).toHaveBeenCalledWith('run-1');
    expect(polling.run()?.state).toBe(State.IN_PROGRESS);
    expect(polling.stages()).toHaveLength(1);
    expect(polling.errors()).toHaveLength(1);
  });

  it('ticks while the run is IN_PROGRESS', () => {
    mount();
    tick(2);

    expect(service.findRun).toHaveBeenCalledTimes(3);
    expect(service.getStages).toHaveBeenCalledTimes(3);
    expect(service.getErrors).toHaveBeenCalledTimes(3);
  });

  it.each([State.COMPLETED, State.FAILED, State.CANCELLED])(
    'issues no further read once the run reads %s',
    (terminal) => {
      service.findRun.mockReturnValue(of(makeRun(terminal)));
      mount();
      const afterLoad = service.findRun.mock.calls.length;

      tick(5);

      expect(service.findRun).toHaveBeenCalledTimes(afterLoad);
    },
  );

  it('keeps the final counters on screen after a terminal state stops the poll', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED)));
    const polling = mount();

    tick(5);

    expect(polling.stages()).toHaveLength(1);
    expect(polling.run()?.state).toBe(State.COMPLETED);
    expect(polling.failed()).toBe(false);
  });

  // COMPLETED_WITH_ERRORS is the one state the run cannot leave on its own, and the run state
  // ALONE cannot say whether a retry is in flight: the retry handler never writes it (a run keeps
  // that state while any customer is unresolved). What it does write is the CUSTOMER stage, moving
  // one job from failed to pending before it enqueues. So the counters, not the state, decide
  // whether there is anything left to watch.
  // A terminal run needs nothing but its own state to be known to be over, so ONE failing read
  // among the three must not keep it alive. Otherwise an operator who can read the run and its
  // stages but not its errors burns the whole failure budget on a COMPLETED run and gets the red
  // "progress unreadable" banner beside a stepper that is showing perfectly correct stages.
  it('stops a terminal run on the first read, even if a sibling read keeps failing', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED)));
    service.getErrors.mockReturnValue(throwError(() => new Error('403')));
    const polling = mount();
    const afterLoad = service.findRun.mock.calls.length;

    tick(5);

    expect(service.findRun).toHaveBeenCalledTimes(afterLoad);
    expect(polling.failed()).toBe(false);
  });

  // The rollup that moves a run out of COMPLETED_WITH_ERRORS is one write away when no unresolved
  // error is left, and that write is NOT in the same transaction as the one that resolved the
  // error. If it never lands, the run sits there for good — so the wait for it is bounded.
  it('waits a bounded number of ticks for the close, then rests', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    service.getStages.mockReturnValue(of([settledStage()]));
    service.getErrors.mockReturnValue(of([]));
    mount();
    const afterLoad = service.findRun.mock.calls.length;

    tick(8);

    expect(service.findRun).toHaveBeenCalledTimes(afterLoad + BILLING_RUN_CLOSING_GRACE_TICKS);
  });

  it('rests on COMPLETED_WITH_ERRORS when no job is in flight', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    service.getStages.mockReturnValue(of([settledStage()]));
    mount();
    const afterLoad = service.findRun.mock.calls.length;

    tick(3);

    expect(service.findRun).toHaveBeenCalledTimes(afterLoad);
  });

  it('keeps reading while the retried job is still pending, however long it takes', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    service.getStages.mockReturnValue(of([makeStage({ jobsFailed: 0, jobsPending: 1 })]));
    const polling = mount();
    polling.restart();
    const afterRestart = service.findRun.mock.calls.length;

    tick(5);

    expect(service.findRun).toHaveBeenCalledTimes(afterRestart + 5);
  });

  it('rests again once the retry lands and the run is still COMPLETED_WITH_ERRORS', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    service.getStages.mockReturnValue(of([makeStage({ jobsFailed: 0, jobsPending: 1 })]));
    const polling = mount();
    polling.restart();
    tick(1);

    // the retry failed again: the job left the queue and the error is unresolved once more
    service.getStages.mockReturnValue(of([settledStage()]));
    tick(1);
    const afterSettling = service.findRun.mock.calls.length;
    tick(5);

    expect(service.findRun).toHaveBeenCalledTimes(afterSettling);
  });

  // Measured against the running engine: a retry can land BEFORE the restart's own read, which then
  // sees COMPLETED_WITH_ERRORS with nothing pending and nothing unresolved. That is not a run at
  // rest — it is a run the rollup is about to move — and resting there leaves the screen showing a
  // state the run has already left, with the resolved error still on it.
  it('keeps reading a COMPLETED_WITH_ERRORS run that has no unresolved error left', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    service.getStages.mockReturnValue(of([settledStage()]));
    service.getErrors.mockReturnValue(of([]));
    mount();
    const afterLoad = service.findRun.mock.calls.length;

    tick(2);

    expect(service.findRun).toHaveBeenCalledTimes(afterLoad + 2);
  });

  // The panel is now the only place the resolved history is visible, so the read carries resolved
  // rows too. What must NOT change is what "at rest" means.
  it('exposes the resolved errors the read returns', () => {
    service.getErrors.mockReturnValue(of([makeError({ id: 'err-done', isResolved: true })]));
    const polling = mount();

    expect(polling.errors().map((error) => error.id)).toEqual(['err-done']);
  });

  it('keeps reading a COMPLETED_WITH_ERRORS run whose only errors are already resolved', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    service.getStages.mockReturnValue(of([settledStage()]));
    service.getErrors.mockReturnValue(of([makeError({ isResolved: true })]));
    mount();
    const afterLoad = service.findRun.mock.calls.length;

    tick(2);

    expect(service.findRun).toHaveBeenCalledTimes(afterLoad + 2);
  });

  it('rests on a run that carries a resolved error beside the one still open', () => {
    // The mixed list is the shape the panel really shows after one retry of two failures. Resting
    // must key on the OPEN one, so a resolved row sitting beside it changes nothing.
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    service.getStages.mockReturnValue(of([settledStage()]));
    service.getErrors.mockReturnValue(
      of([makeError({ id: 'err-done', isResolved: true }), makeError({ id: 'err-open' })]),
    );
    mount();
    const atRest = service.findRun.mock.calls.length;

    tick(3);

    expect(service.findRun).toHaveBeenCalledTimes(atRest);
  });

  it('restart() reads immediately and re-arms whatever it read last time', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    service.getStages.mockReturnValue(of([settledStage()]));
    const polling = mount();
    tick(3);
    const atRest = service.findRun.mock.calls.length;

    service.getStages.mockReturnValue(of([makeStage({ jobsFailed: 0, jobsPending: 1 })]));
    polling.restart();
    expect(service.findRun).toHaveBeenCalledTimes(atRest + 1);

    tick(2);
    expect(service.findRun).toHaveBeenCalledTimes(atRest + 3);
  });

  it('stops again once the restarted run reaches a state that can no longer advance', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    service.getStages.mockReturnValue(of([makeStage({ jobsFailed: 0, jobsPending: 1 })]));
    const polling = mount();
    polling.restart();

    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED)));
    tick(1);
    const afterCompletion = service.findRun.mock.calls.length;

    tick(3);
    expect(service.findRun).toHaveBeenCalledTimes(afterCompletion);
  });

  it('issues no read while the tab is hidden', () => {
    mount();
    const afterLoad = service.findRun.mock.calls.length;
    hide(true);

    tick(4);

    expect(service.findRun).toHaveBeenCalledTimes(afterLoad);
  });

  it('re-fetches immediately when the tab becomes visible again', () => {
    mount();
    hide(true);
    tick(2);
    const whileHidden = service.findRun.mock.calls.length;

    hide(false);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(service.findRun).toHaveBeenCalledTimes(whileHidden + 1);
  });

  it('does not re-fetch on a visibilitychange that hides the tab', () => {
    mount();
    const afterLoad = service.findRun.mock.calls.length;

    hide(true);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(service.findRun).toHaveBeenCalledTimes(afterLoad);
  });

  it('keeps the previous snapshot and the poll alive through one failed read', () => {
    const polling = mount();
    expect(polling.stages()).toHaveLength(1);

    service.findRun.mockReturnValueOnce(throwError(() => new Error('boom')));
    service.getStages.mockReturnValueOnce(throwError(() => new Error('boom')));
    service.getErrors.mockReturnValueOnce(throwError(() => new Error('boom')));
    tick(1);

    expect(polling.run()?.state).toBe(State.IN_PROGRESS);
    expect(polling.stages()).toHaveLength(1);
    expect(polling.errors()).toHaveLength(1);
    expect(polling.failed()).toBe(false);

    const afterFailure = service.findRun.mock.calls.length;
    tick(1);
    expect(service.findRun).toHaveBeenCalledTimes(afterFailure + 1);
  });

  it('stops after the budget of consecutive failures and raises the error state', () => {
    const polling = mount();

    service.findRun.mockReturnValue(throwError(() => new Error('boom')));
    service.getStages.mockReturnValue(throwError(() => new Error('boom')));
    service.getErrors.mockReturnValue(throwError(() => new Error('boom')));

    tick(BILLING_RUN_POLLING_FAILURE_BUDGET);
    expect(polling.failed()).toBe(true);

    const afterGivingUp = service.findRun.mock.calls.length;
    tick(3);
    expect(service.findRun).toHaveBeenCalledTimes(afterGivingUp);
  });

  // With `errorPolicy: 'all'` a GraphQL error reaches the service through `next` with `data: null`,
  // so `findRun` emits `null` instead of erroring. That read failed just as a network error does,
  // and the budget must see it, or a persistent error keeps the poll (and its toast) alive forever.
  it('counts a run read that returns null as a failure and gives up after the budget', () => {
    const polling = mount();

    service.findRun.mockReturnValue(of(null));
    tick(BILLING_RUN_POLLING_FAILURE_BUDGET);

    expect(polling.failed()).toBe(true);
    // a failed read must not blank the screen
    expect(polling.run()?.state).toBe(State.IN_PROGRESS);

    const afterGivingUp = service.findRun.mock.calls.length;
    tick(3);
    expect(service.findRun).toHaveBeenCalledTimes(afterGivingUp);
  });

  it('does not let a null run read reset the streak of consecutive failures', () => {
    const polling = mount();

    service.findRun
      .mockReturnValueOnce(throwError(() => new Error('boom')))
      .mockReturnValueOnce(of(null))
      .mockReturnValueOnce(throwError(() => new Error('boom')));
    tick(BILLING_RUN_POLLING_FAILURE_BUDGET);

    expect(polling.failed()).toBe(true);
  });

  it('resets the failure budget when a read succeeds in between', () => {
    const polling = mount();

    for (let i = 0; i < BILLING_RUN_POLLING_FAILURE_BUDGET * 2; i++) {
      service.findRun.mockReturnValueOnce(throwError(() => new Error('boom')));
      service.getStages.mockReturnValueOnce(throwError(() => new Error('boom')));
      service.getErrors.mockReturnValueOnce(throwError(() => new Error('boom')));
      tick(1); // fails
      tick(1); // succeeds, clearing the streak
    }

    expect(polling.failed()).toBe(false);
  });

  it('re-arms the poll when the operator restarts a poll that gave up', () => {
    const polling = mount();

    service.findRun.mockReturnValue(throwError(() => new Error('boom')));
    service.getStages.mockReturnValue(throwError(() => new Error('boom')));
    service.getErrors.mockReturnValue(throwError(() => new Error('boom')));
    tick(BILLING_RUN_POLLING_FAILURE_BUDGET);
    expect(polling.failed()).toBe(true);

    service.findRun.mockReturnValue(of(makeRun(State.IN_PROGRESS)));
    service.getStages.mockReturnValue(of([makeStage()]));
    service.getErrors.mockReturnValue(of([makeError()]));

    polling.restart();
    expect(polling.failed()).toBe(false);

    const afterRestart = service.findRun.mock.calls.length;
    tick(2);
    expect(service.findRun).toHaveBeenCalledTimes(afterRestart + 2);
  });

  it('issues no request once the injection context is destroyed', () => {
    mount();
    tick(1);
    const beforeDestroy = service.findRun.mock.calls.length;

    fixture.destroy();
    tick(5);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(service.findRun).toHaveBeenCalledTimes(beforeDestroy);
  });

  it('issues no request at all while the run id is absent', () => {
    @Component({ template: '' })
    class NoIdHost {
      readonly polling: BillingRunPollingState = useBillingRunPolling(() => null);
    }

    TestBed.configureTestingModule({
      imports: [NoIdHost],
      providers: [{ provide: BillingRunControlService, useValue: service }],
    });
    const noIdFixture = TestBed.createComponent(NoIdHost);
    noIdFixture.detectChanges();

    tick(3);

    expect(service.findRun).not.toHaveBeenCalled();
    noIdFixture.destroy();
  });
});
