import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  BillerBillingRunStageStageEnum as Stage,
  BillerBillingRunStateEnum as State,
  type BillerBillingRunStage,
} from '@src/src/app/aurora.types';
import { resolveStageSteps } from '../data-access/billing-run.derive';
import { BillingRunStepperComponent } from './billing-run-stepper.component';

function makeStage(overrides: Partial<BillerBillingRunStage>): BillerBillingRunStage {
  return {
    __typename: 'BillerBillingRunStage',
    id: `stage-${overrides.stage}`,
    billingRunId: 'run-1',
    stage: Stage.SYNC,
    jobsTotal: 0,
    jobsCompleted: 0,
    jobsFailed: 0,
    jobsPending: 0,
    startedAt: null,
    finishedAt: null,
    ...overrides,
  } as BillerBillingRunStage;
}

describe('BillingRunStepperComponent', () => {
  let fixture: ComponentFixture<BillingRunStepperComponent>;

  function setup(rows: BillerBillingRunStage[], state: State | null) {
    TestBed.configureTestingModule({
      imports: [
        BillingRunStepperComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });

    fixture = TestBed.createComponent(BillingRunStepperComponent);
    fixture.componentRef.setInput('steps', resolveStageSteps(rows));
    fixture.componentRef.setInput('state', state);
    fixture.detectChanges();
  }

  function rows(): HTMLElement[] {
    return [...fixture.nativeElement.querySelectorAll('[data-testid="stage-row"]')];
  }

  function row(stage: Stage): HTMLElement {
    return rows().find((el) => el.dataset['stage'] === stage)!;
  }

  function counter(stage: Stage, name: string): string {
    return row(stage).querySelector(`[data-testid="stage-${name}"]`)!.textContent!.trim();
  }

  function timestamp(stage: Stage, name: 'started-at' | 'finished-at'): string | null {
    return row(stage).querySelector(`[data-testid="stage-${name}"]`)?.textContent?.trim() ?? null;
  }

  /**
   * The local `DD-MM-YYYY HH:mm` rendering of a UTC instant, derived from `Date` getters rather
   * than from the formatter under test, so the expectation holds under any TZ the suite runs in.
   */
  function localDateTime(iso: string): string {
    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  const inFlight = [
    makeStage({
      stage: Stage.SYNC,
      startedAt: '2026-07-01T10:00:00Z',
      finishedAt: '2026-07-01T10:00:05Z',
      jobsTotal: 1,
      jobsCompleted: 1,
    }),
    makeStage({
      stage: Stage.CYCLE,
      startedAt: '2026-07-01T10:00:05Z',
      finishedAt: '2026-07-01T10:00:06Z',
      jobsTotal: 1,
      jobsCompleted: 1,
    }),
    makeStage({
      stage: Stage.CUSTOMER,
      startedAt: '2026-07-01T10:00:06Z',
      jobsTotal: 7,
      jobsCompleted: 5,
      jobsFailed: 1,
      jobsPending: 1,
    }),
  ];

  it('renders six stage rows for a three-row input', () => {
    setup(inFlight, State.IN_PROGRESS);

    expect(rows()).toHaveLength(6);
    expect(rows().map((el) => el.dataset['stage'])).toEqual([
      Stage.SYNC,
      Stage.CYCLE,
      Stage.CUSTOMER,
      Stage.INVOICE,
      Stage.PDF,
      Stage.REMITTANCE,
    ]);
  });

  it('renders a stage with no row as pending with zero counters', () => {
    setup(inFlight, State.IN_PROGRESS);

    expect(row(Stage.PDF).dataset['status']).toBe('pending');
    expect(counter(Stage.PDF, 'total')).toBe('0');
    expect(counter(Stage.PDF, 'completed')).toBe('0');
    expect(counter(Stage.PDF, 'failed')).toBe('0');
    expect(counter(Stage.PDF, 'pending')).toBe('0');
  });

  it('renders the current stage counters exactly as reported', () => {
    setup(inFlight, State.IN_PROGRESS);

    expect(row(Stage.CUSTOMER).dataset['status']).toBe('current');
    expect(counter(Stage.CUSTOMER, 'total')).toBe('7');
    expect(counter(Stage.CUSTOMER, 'completed')).toBe('5');
    expect(counter(Stage.CUSTOMER, 'failed')).toBe('1');
    expect(counter(Stage.CUSTOMER, 'pending')).toBe('1');
  });

  it('renders both stage timestamps in the local frame', () => {
    setup(inFlight, State.IN_PROGRESS);

    expect(timestamp(Stage.SYNC, 'started-at')).toBe(localDateTime('2026-07-01T10:00:00Z'));
    expect(timestamp(Stage.SYNC, 'finished-at')).toBe(localDateTime('2026-07-01T10:00:05Z'));
  });

  it('omits the end timestamp of a stage that is still running', () => {
    setup(inFlight, State.IN_PROGRESS);

    expect(timestamp(Stage.CUSTOMER, 'started-at')).toBe(localDateTime('2026-07-01T10:00:06Z'));
    expect(timestamp(Stage.CUSTOMER, 'finished-at')).toBeNull();
  });

  it('omits both timestamps of a stage the engine has not reached', () => {
    setup(inFlight, State.IN_PROGRESS);

    expect(timestamp(Stage.PDF, 'started-at')).toBeNull();
    expect(timestamp(Stage.PDF, 'finished-at')).toBeNull();
  });

  it('renders the six stages for a run that has no stage row at all', () => {
    setup([], State.CREATED);

    expect(rows()).toHaveLength(6);
    expect(rows().every((el) => el.dataset['status'] === 'pending')).toBe(true);
    // "Never an empty area between the launch and the first counter": every row carries its four
    // counters at zero, so the operator reads six waiting stages rather than blank space.
    expect(
      rows().every((el) =>
        ['total', 'completed', 'failed', 'pending'].every(
          (name) => el.querySelector(`[data-testid="stage-${name}"]`) !== null,
        ),
      ),
    ).toBe(true);
    expect(counter(Stage.SYNC, 'total')).toBe('0');
  });

  it.each([State.CREATED, State.VALIDATING])('says the run is starting while it is %s', (state) => {
    setup([], state);

    expect(fixture.nativeElement.querySelector('[data-testid="stepper-starting"]')).not.toBeNull();
  });

  it('stops saying the run is starting once it is IN_PROGRESS', () => {
    setup(inFlight, State.IN_PROGRESS);

    expect(fixture.nativeElement.querySelector('[data-testid="stepper-starting"]')).toBeNull();
  });

  it('renders every stage finished with zero jobs for a zero-customer run', () => {
    const zeroCustomerRun = [
      Stage.SYNC,
      Stage.CYCLE,
      Stage.CUSTOMER,
      Stage.INVOICE,
      Stage.PDF,
      Stage.REMITTANCE,
    ].map((stage) =>
      makeStage({
        stage,
        startedAt: '2026-07-01T10:00:00Z',
        finishedAt: '2026-07-01T10:00:01Z',
        jobsTotal: 0,
      }),
    );

    setup(zeroCustomerRun, State.COMPLETED);

    expect(rows()).toHaveLength(6);
    expect(rows().every((el) => el.dataset['status'] === 'finished')).toBe(true);
    expect(counter(Stage.CUSTOMER, 'total')).toBe('0');
  });

  // The badge itself, not the box around it: that box is unconditional in the template, so
  // asserting its presence proved nothing. Transloco carries no bundle here, so the badge renders
  // the key it was given — which is exactly the binding under test.
  it('shows the state the run is actually in, not merely a place to show one', () => {
    setup(inFlight, State.IN_PROGRESS);

    const badge = fixture.nativeElement.querySelector('[data-testid="stepper-state"]');
    expect(badge.textContent).toContain(State.IN_PROGRESS);
  });

  it('shows a terminal state as readily as one in flight', () => {
    setup(inFlight, State.COMPLETED_WITH_ERRORS);

    const badge = fixture.nativeElement.querySelector('[data-testid="stepper-state"]');
    expect(badge.textContent).toContain(State.COMPLETED_WITH_ERRORS);
  });

  // The bar takes a percentage and ignores `max`: bind the raw counters and a finished stage paints
  // a two-percent stub, which is what the operator complained about. Assert what the DOM ends up
  // with, because the arithmetic alone passing is what let that ship.
  it('fills the whole track for a finished stage and draws none for a stage with no job', () => {
    setup(inFlight, State.IN_PROGRESS);

    const bar = (stage: Stage) => row(stage).querySelector('[role="progressbar"]');

    expect(bar(Stage.SYNC)!.getAttribute('aria-valuenow')).toBe('100');
    expect(bar(Stage.SYNC)!.getAttribute('aria-valuemax')).toBe('100');
    // 5 of 7 completed.
    expect(bar(Stage.CUSTOMER)!.getAttribute('aria-valuenow')).toBe('71');
    // Zero jobs draws no track at all rather than a full or an empty one.
    expect(bar(Stage.PDF)).toBeNull();
  });
});
