import {
  buildFinishEventResult,
  deriveFinishEventDialogVisibility,
  OTHER_ISSUE_TYPE_ID,
} from './finish-event-dialog.derive';
import { ProductionPlanningProductionOrderPositionEventTypeStopEnum as TypeStop } from '@src/src/app/aurora.types';

describe('deriveFinishEventDialogVisibility', () => {
  it('should hide both the issue-type selector and observations when no reason is chosen', () => {
    expect(deriveFinishEventDialogVisibility(null, null)).toEqual({
      showIssueTypeSelector: false,
      showObservations: false,
    });
  });

  it('should show only the issue-type selector for ISSUE without the "other" sentinel selected', () => {
    expect(deriveFinishEventDialogVisibility(TypeStop.ISSUE, 'issue-type-1')).toEqual({
      showIssueTypeSelector: true,
      showObservations: false,
    });
  });

  it('should show observations too when ISSUE + the "other" sentinel is selected', () => {
    expect(deriveFinishEventDialogVisibility(TypeStop.ISSUE, OTHER_ISSUE_TYPE_ID)).toEqual({
      showIssueTypeSelector: true,
      showObservations: true,
    });
  });

  it('should show only observations for OTHER (no issue-type selector at all)', () => {
    expect(deriveFinishEventDialogVisibility(TypeStop.OTHER, null)).toEqual({
      showIssueTypeSelector: false,
      showObservations: true,
    });
  });

  it('should show neither for PROCESS_COMPLETED / WORK_STOP', () => {
    expect(deriveFinishEventDialogVisibility(TypeStop.PROCESS_COMPLETED, null)).toEqual({
      showIssueTypeSelector: false,
      showObservations: false,
    });
    expect(deriveFinishEventDialogVisibility(TypeStop.WORK_STOP, null)).toEqual({
      showIssueTypeSelector: false,
      showObservations: false,
    });
  });
});

describe('buildFinishEventResult (BR-PROD-EVENT-001)', () => {
  it('should return null when no reason has been chosen', () => {
    expect(buildFinishEventResult(null, null, '')).toBeNull();
  });

  it('should build a result for PROCESS_COMPLETED with no issueType/observations required', () => {
    expect(buildFinishEventResult(TypeStop.PROCESS_COMPLETED, null, '')).toEqual({
      typeStop: TypeStop.PROCESS_COMPLETED,
      issueTypeId: null,
      observations: '',
    });
  });

  it('should reject ISSUE with the "other" sentinel and empty observations', () => {
    expect(buildFinishEventResult(TypeStop.ISSUE, OTHER_ISSUE_TYPE_ID, '')).toBeNull();
    expect(buildFinishEventResult(TypeStop.ISSUE, OTHER_ISSUE_TYPE_ID, '   ')).toBeNull();
  });

  it('should accept ISSUE with the "other" sentinel when observations are non-empty', () => {
    expect(buildFinishEventResult(TypeStop.ISSUE, OTHER_ISSUE_TYPE_ID, 'Machine jammed')).toEqual({
      typeStop: TypeStop.ISSUE,
      issueTypeId: null,
      observations: 'Machine jammed',
    });
  });

  it('should accept ISSUE with a real issueTypeId even without observations', () => {
    expect(buildFinishEventResult(TypeStop.ISSUE, 'issue-type-1', '')).toEqual({
      typeStop: TypeStop.ISSUE,
      issueTypeId: 'issue-type-1',
      observations: '',
    });
  });

  it('should reject ISSUE with no issueType selected at all and no observations', () => {
    expect(buildFinishEventResult(TypeStop.ISSUE, null, '')).toBeNull();
  });

  it('should accept OTHER only when observations are non-empty', () => {
    expect(buildFinishEventResult(TypeStop.OTHER, null, '')).toBeNull();
    expect(buildFinishEventResult(TypeStop.OTHER, null, 'Line stopped for cleaning')).toEqual({
      typeStop: TypeStop.OTHER,
      issueTypeId: null,
      observations: 'Line stopped for cleaning',
    });
  });
});
