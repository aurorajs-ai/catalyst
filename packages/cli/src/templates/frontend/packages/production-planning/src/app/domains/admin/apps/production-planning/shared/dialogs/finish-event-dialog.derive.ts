import type { ProductionPlanningProductionOrderPositionEventTypeStopEnum as TypeStop } from '@src/src/app/aurora.types';

/** Sentinel value for the "other" issue-type option (free-text observations instead of a catalog entry). */
export const OTHER_ISSUE_TYPE_ID = '__other__';

export interface FinishEventDialogResult {
  typeStop: TypeStop;
  issueTypeId: string | null;
  observations: string;
}

/** Which optional controls the dialog shows for the currently selected reason. */
export function deriveFinishEventDialogVisibility(
  typeStop: TypeStop | null,
  selectedIssueTypeId: string | null,
): { showIssueTypeSelector: boolean; showObservations: boolean } {
  const isIssue = typeStop === 'ISSUE';
  const isOther = typeStop === 'OTHER';
  return {
    showIssueTypeSelector: isIssue,
    showObservations: isOther || (isIssue && selectedIssueTypeId === OTHER_ISSUE_TYPE_ID),
  };
}

/**
 * Builds the dialog result, or `null` if the current selection violates
 * BR-PROD-EVENT-001 (`typeStop=ISSUE` requires an `issueTypeId` OR
 * non-empty `observations`) or no reason was chosen at all. `OTHER` always
 * requires non-empty observations (there is no catalog entry for it).
 */
export function buildFinishEventResult(
  typeStop: TypeStop | null,
  selectedIssueTypeId: string | null,
  observations: string,
): FinishEventDialogResult | null {
  if (!typeStop) return null;

  const trimmedObservations = observations.trim();

  if (typeStop === 'OTHER') {
    if (!trimmedObservations) return null;
    return { typeStop, issueTypeId: null, observations: trimmedObservations };
  }

  if (typeStop === 'ISSUE') {
    const hasRealIssueType = !!selectedIssueTypeId && selectedIssueTypeId !== OTHER_ISSUE_TYPE_ID;
    if (!hasRealIssueType && !trimmedObservations) return null;
    return {
      typeStop,
      issueTypeId: hasRealIssueType ? selectedIssueTypeId : null,
      observations: trimmedObservations,
    };
  }

  return { typeStop, issueTypeId: null, observations: trimmedObservations };
}
