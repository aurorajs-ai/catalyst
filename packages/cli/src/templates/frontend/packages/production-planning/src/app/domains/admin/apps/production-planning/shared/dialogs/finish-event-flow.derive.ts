import type { ProductionPlanningProductionOrderPositionEventTypeStopEnum as TypeStop } from '@src/src/app/aurora.types';
import type { FinishEventDialogResult } from './finish-event-dialog.derive';

/** Whether the weight-input dialog must run before the reason dialog. */
export function requiresWeightDialog(event: { process?: { isWeightRequired: boolean } | null }): boolean {
  return event.process?.isWeightRequired === true;
}

export interface FinishProductionPayload {
  id: string;
  weight: number | undefined;
  typeStop: TypeStop;
  issueTypeId: string | null;
  observations: string;
}

/**
 * Combines the two dialog steps into the `finish-production` mutation
 * payload. Returns `null` when the reason step is missing (cancelled at
 * any point in the flow) — the orchestrator must not call the mutation.
 */
export function buildFinishProductionPayload(
  eventId: string,
  weightGrams: number | null | undefined,
  reason: FinishEventDialogResult | undefined,
): FinishProductionPayload | null {
  if (!reason) return null;
  return {
    id: eventId,
    weight: weightGrams ?? undefined,
    typeStop: reason.typeStop,
    issueTypeId: reason.issueTypeId,
    observations: reason.observations,
  };
}
