import { GapFinderStudyRunCurrentStepEnum, GapFinderStudyRunStatusEnum } from '@src/src/app/aurora.types';
import { deriveStepperState } from './launch-stepper.derive';
import type { StudyRunSnapshot } from './launch.types';

function run(overrides: Partial<StudyRunSnapshot>): StudyRunSnapshot {
  return {
    status: GapFinderStudyRunStatusEnum.QUEUED,
    currentStep: null,
    studyId: null,
    error: null,
    ...overrides,
  };
}

function stateOf(steps: ReturnType<typeof deriveStepperState>['steps'], id: string): string {
  return steps.find((step) => step.id === id)!.state;
}

describe('deriveStepperState', () => {
  it('QUEUED: every real step pending, future-capability steps honest, 0% progress', () => {
    const result = deriveStepperState(run({ status: GapFinderStudyRunStatusEnum.QUEUED }));

    expect(result.status).toBe('queued');
    expect(stateOf(result.steps, 'fundamentals')).toBe('pending');
    expect(stateOf(result.steps, 'peers')).toBe('pending');
    expect(stateOf(result.steps, 'valuation')).toBe('pending');
    expect(stateOf(result.steps, 'quality')).toBe('pending');
    expect(stateOf(result.steps, 'sentiment')).toBe('future-capability');
    expect(stateOf(result.steps, 'report')).toBe('future-capability');
    expect(result.progressPct).toBe(0);
    expect(result.studyId).toBeNull();
  });

  it('RUNNING/INGESTION: fundamentals + peers active, valuation/quality pending', () => {
    const result = deriveStepperState(
      run({
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: GapFinderStudyRunCurrentStepEnum.INGESTION,
      }),
    );

    expect(result.status).toBe('running');
    expect(stateOf(result.steps, 'fundamentals')).toBe('active');
    expect(stateOf(result.steps, 'peers')).toBe('active');
    expect(stateOf(result.steps, 'valuation')).toBe('pending');
    expect(stateOf(result.steps, 'quality')).toBe('pending');
    expect(result.progressPct).toBe(0);
  });

  it('RUNNING/CALCULATION: fundamentals + peers done, valuation active, quality pending', () => {
    const result = deriveStepperState(
      run({
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: GapFinderStudyRunCurrentStepEnum.CALCULATION,
      }),
    );

    expect(stateOf(result.steps, 'fundamentals')).toBe('done');
    expect(stateOf(result.steps, 'peers')).toBe('done');
    expect(stateOf(result.steps, 'valuation')).toBe('active');
    expect(stateOf(result.steps, 'quality')).toBe('pending');
    expect(result.progressPct).toBe(50); // 2 of 4 real steps done
  });

  it('RUNNING/PERSISTENCE: fundamentals + peers + valuation done, quality active', () => {
    const result = deriveStepperState(
      run({
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: GapFinderStudyRunCurrentStepEnum.PERSISTENCE,
      }),
    );

    expect(stateOf(result.steps, 'fundamentals')).toBe('done');
    expect(stateOf(result.steps, 'peers')).toBe('done');
    expect(stateOf(result.steps, 'valuation')).toBe('done');
    expect(stateOf(result.steps, 'quality')).toBe('active');
    expect(result.progressPct).toBe(75); // 3 of 4 real steps done
  });

  it('DONE: all real steps done, studyId surfaced, progress 100%', () => {
    const result = deriveStepperState(
      run({ status: GapFinderStudyRunStatusEnum.DONE, currentStep: null, studyId: 'study-42' }),
    );

    expect(result.status).toBe('done');
    expect(stateOf(result.steps, 'fundamentals')).toBe('done');
    expect(stateOf(result.steps, 'peers')).toBe('done');
    expect(stateOf(result.steps, 'valuation')).toBe('done');
    expect(stateOf(result.steps, 'quality')).toBe('done');
    expect(result.progressPct).toBe(100);
    expect(result.studyId).toBe('study-42');
  });

  it('FAILED: surfaces the error, marks fundamentals as error (honest — currentStep is null on FAILED per backend design), never fabricates done elsewhere', () => {
    const result = deriveStepperState(
      run({
        status: GapFinderStudyRunStatusEnum.FAILED,
        currentStep: null,
        error: 'SourceDownError: fmp is down',
      }),
    );

    expect(result.status).toBe('failed');
    expect(result.error).toBe('SourceDownError: fmp is down');
    expect(stateOf(result.steps, 'fundamentals')).toBe('error');
    expect(stateOf(result.steps, 'peers')).not.toBe('done');
    expect(stateOf(result.steps, 'valuation')).not.toBe('done');
    expect(stateOf(result.steps, 'quality')).not.toBe('done');
    expect(result.progressPct).toBe(0);
  });

  it('future-capability steps (sentiment, informe) are NEVER active or done, in any state', () => {
    const snapshots = [
      run({ status: GapFinderStudyRunStatusEnum.QUEUED }),
      run({
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: GapFinderStudyRunCurrentStepEnum.INGESTION,
      }),
      run({
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: GapFinderStudyRunCurrentStepEnum.CALCULATION,
      }),
      run({
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: GapFinderStudyRunCurrentStepEnum.PERSISTENCE,
      }),
      run({ status: GapFinderStudyRunStatusEnum.DONE, studyId: 's1' }),
      run({ status: GapFinderStudyRunStatusEnum.FAILED, error: 'boom' }),
    ];

    for (const snapshot of snapshots) {
      const result = deriveStepperState(snapshot);
      expect(stateOf(result.steps, 'sentiment')).toBe('future-capability');
      expect(stateOf(result.steps, 'report')).toBe('future-capability');
    }
  });

  it('renders the 6 steps in the fixed design order', () => {
    const result = deriveStepperState(run({ status: GapFinderStudyRunStatusEnum.QUEUED }));

    expect(result.steps.map((step) => step.id)).toEqual([
      'fundamentals',
      'peers',
      'valuation',
      'sentiment',
      'report',
      'quality',
    ]);
  });
});
