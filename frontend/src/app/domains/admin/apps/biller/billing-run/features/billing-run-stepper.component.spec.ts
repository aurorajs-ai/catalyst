import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  BillerBillingRunStageStageEnum as Stage,
  BillerBillingRunStateEnum as State,
  type BillerBillingRunStage,
} from '@src/src/app/aurora.types';
import { BillingRunStepperComponent } from './billing-run-stepper.component';
import { resolveStageSteps } from './billing-run-panel.view';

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

  const inFlight = [
    makeStage({ stage: Stage.SYNC, startedAt: '2026-07-01T10:00:00Z', finishedAt: '2026-07-01T10:00:05Z', jobsTotal: 1, jobsCompleted: 1 }),
    makeStage({ stage: Stage.CYCLE, startedAt: '2026-07-01T10:00:05Z', finishedAt: '2026-07-01T10:00:06Z', jobsTotal: 1, jobsCompleted: 1 }),
    makeStage({ stage: Stage.CUSTOMER, startedAt: '2026-07-01T10:00:06Z', jobsTotal: 7, jobsCompleted: 5, jobsFailed: 1, jobsPending: 1 }),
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

  it('renders the six stages for a run that has no stage row at all', () => {
    setup([], State.CREATED);

    expect(rows()).toHaveLength(6);
    expect(rows().every((el) => el.dataset['status'] === 'pending')).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-testid="stepper-empty"]')).toBeNull();
  });

  it.each([State.CREATED, State.VALIDATING])(
    'says the run is starting while it is %s',
    (state) => {
      setup([], state);

      expect(fixture.nativeElement.querySelector('[data-testid="stepper-starting"]')).not.toBeNull();
    },
  );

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

  it('shows the run state', () => {
    setup(inFlight, State.IN_PROGRESS);

    expect(fixture.nativeElement.querySelector('[data-testid="stepper-state"]')).not.toBeNull();
  });
});
