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
import { of, throwError } from 'rxjs';
import { BillingRunControlService } from './billing-run-control.service';
import {
  BILLING_RUN_POLLING_FAILURE_BUDGET,
  BILLING_RUN_POLLING_INTERVAL_MS,
  useBillingRunPolling,
  type BillingRunPollingState,
} from './use-billing-run-polling';

function makeRun(state: State): BillerBillingRun {
  return { __typename: 'BillerBillingRun', id: 'run-1', state } as BillerBillingRun;
}

function makeStage(): BillerBillingRunStage {
  return {
    __typename: 'BillerBillingRunStage',
    id: 'stage-1',
    stage: Stage.CUSTOMER,
    jobsTotal: 7,
    jobsCompleted: 5,
    jobsFailed: 1,
    jobsPending: 1,
  } as BillerBillingRunStage;
}

function makeError(): BillerBillingRunError {
  return {
    __typename: 'BillerBillingRunError',
    id: 'err-1',
    customerId: 'customer-1',
    attempts: 3,
    error: 'SimulatedFailureError',
    isResolved: false,
  } as BillerBillingRunError;
}

/** Stub of the module's Apollo service — no module mocking, the runner has `isolate: false`. */
function makeService() {
  return {
    findRun: vi.fn(() => of(makeRun(State.IN_PROGRESS))),
    getStages: vi.fn(() => of([makeStage()])),
    getUnresolvedErrors: vi.fn(() => of([makeError()])),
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
    expect(service.getUnresolvedErrors).toHaveBeenCalledTimes(1);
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
    expect(service.getUnresolvedErrors).toHaveBeenCalledTimes(3);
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

  it('goes idle on COMPLETED_WITH_ERRORS and polls again only after restart()', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    const polling = mount();
    const afterLoad = service.findRun.mock.calls.length;

    tick(3);
    expect(service.findRun).toHaveBeenCalledTimes(afterLoad);

    polling.restart();
    expect(service.findRun).toHaveBeenCalledTimes(afterLoad + 1);
  });

  // A retry's worker has not necessarily moved the run by the time `restart()` reads it, so the
  // restart buys exactly ONE reading of the state it is trying to leave. Exactly one: a run that
  // settles BACK on COMPLETED_WITH_ERRORS is at rest again, and polling a run that cannot change
  // without an operator is three requests every three seconds for as long as the screen stays open.
  it('grants a restart one reading of COMPLETED_WITH_ERRORS before believing it', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    const polling = mount();
    polling.restart();
    const afterRestart = service.findRun.mock.calls.length;

    tick(1);

    expect(service.findRun).toHaveBeenCalledTimes(afterRestart + 1);
  });

  it('returns to rest when the retried run settles back on COMPLETED_WITH_ERRORS', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    const polling = mount();
    polling.restart();

    tick(1);
    const afterSettling = service.findRun.mock.calls.length;
    tick(5);

    expect(service.findRun).toHaveBeenCalledTimes(afterSettling);
  });

  it('re-arms on a SECOND retry, so one exhausted restart does not disable the poll', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
    const polling = mount();
    polling.restart();
    tick(3);
    const atRest = service.findRun.mock.calls.length;

    polling.restart();

    expect(service.findRun).toHaveBeenCalledTimes(atRest + 1);
  });

  it('stops again once the restarted run reaches a state that can no longer advance', () => {
    service.findRun.mockReturnValue(of(makeRun(State.COMPLETED_WITH_ERRORS)));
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
    service.getUnresolvedErrors.mockReturnValueOnce(throwError(() => new Error('boom')));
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
    service.getUnresolvedErrors.mockReturnValue(throwError(() => new Error('boom')));

    tick(BILLING_RUN_POLLING_FAILURE_BUDGET);
    expect(polling.failed()).toBe(true);

    const afterGivingUp = service.findRun.mock.calls.length;
    tick(3);
    expect(service.findRun).toHaveBeenCalledTimes(afterGivingUp);
  });

  it('resets the failure budget when a read succeeds in between', () => {
    const polling = mount();

    for (let i = 0; i < BILLING_RUN_POLLING_FAILURE_BUDGET * 2; i++) {
      service.findRun.mockReturnValueOnce(throwError(() => new Error('boom')));
      service.getStages.mockReturnValueOnce(throwError(() => new Error('boom')));
      service.getUnresolvedErrors.mockReturnValueOnce(throwError(() => new Error('boom')));
      tick(1); // fails
      tick(1); // succeeds, clearing the streak
    }

    expect(polling.failed()).toBe(false);
  });

  it('re-arms the poll when the operator restarts a poll that gave up', () => {
    const polling = mount();

    service.findRun.mockReturnValue(throwError(() => new Error('boom')));
    service.getStages.mockReturnValue(throwError(() => new Error('boom')));
    service.getUnresolvedErrors.mockReturnValue(throwError(() => new Error('boom')));
    tick(BILLING_RUN_POLLING_FAILURE_BUDGET);
    expect(polling.failed()).toBe(true);

    service.findRun.mockReturnValue(of(makeRun(State.IN_PROGRESS)));
    service.getStages.mockReturnValue(of([makeStage()]));
    service.getUnresolvedErrors.mockReturnValue(of([makeError()]));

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
