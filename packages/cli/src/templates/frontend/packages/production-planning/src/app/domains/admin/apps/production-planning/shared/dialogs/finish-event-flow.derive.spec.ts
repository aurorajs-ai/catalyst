import {
  buildFinishProductionPayload,
  requiresWeightDialog,
} from './finish-event-flow.derive';
import { ProductionPlanningProductionOrderPositionEventTypeStopEnum as TypeStop } from '@src/src/app/aurora.types';

describe('requiresWeightDialog', () => {
  it('should require the weight dialog when the process demands weight', () => {
    expect(requiresWeightDialog({ process: { isWeightRequired: true } })).toBe(true);
  });

  it('should not require it when the process does not demand weight', () => {
    expect(requiresWeightDialog({ process: { isWeightRequired: false } })).toBe(false);
  });

  it('should not require it when there is no process (defensive default)', () => {
    expect(requiresWeightDialog({ process: null })).toBe(false);
    expect(requiresWeightDialog({})).toBe(false);
  });
});

describe('buildFinishProductionPayload', () => {
  it('should return null when the reason step was cancelled', () => {
    expect(buildFinishProductionPayload('event-1', 1500, undefined)).toBeNull();
  });

  it('should build the payload with the weight and the chosen reason', () => {
    expect(
      buildFinishProductionPayload('event-1', 1500, {
        typeStop: TypeStop.PROCESS_COMPLETED,
        issueTypeId: null,
        observations: '',
      }),
    ).toEqual({
      id: 'event-1',
      weight: 1500,
      typeStop: TypeStop.PROCESS_COMPLETED,
      issueTypeId: null,
      observations: '',
    });
  });

  it('should build the payload with an undefined weight when the process did not require it', () => {
    expect(
      buildFinishProductionPayload('event-1', undefined, {
        typeStop: TypeStop.WORK_STOP,
        issueTypeId: null,
        observations: '',
      }),
    ).toEqual({
      id: 'event-1',
      weight: undefined,
      typeStop: TypeStop.WORK_STOP,
      issueTypeId: null,
      observations: '',
    });
  });

  it('should NOT build a payload when the weight step was cancelled (weight is null, not undefined/omitted)', () => {
    // null means "the weight dialog was required and the user cancelled it" —
    // distinct from undefined ("weight not required"). Both are legitimate
    // cancel points; the flow orchestrator never reaches buildFinishProductionPayload
    // in that case, but the guard is defensive.
    expect(buildFinishProductionPayload('event-1', null, undefined)).toBeNull();
  });
});
