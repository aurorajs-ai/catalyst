import type { AutomationStateMachineState } from '@api/graphql.js';
import type { AutomationStateMachineStateSnapshot } from '../ports/index.js';

/**
 * Maps a generated state to the port snapshot. Callers must have asked for
 * `relations: { category: true }`; a state always has its category (FK), so a missing relation is a
 * wiring defect and fails loudly here instead of yielding an empty category code.
 */
export function toAutomationStateMachineStateSnapshot(
  state: AutomationStateMachineState,
): AutomationStateMachineStateSnapshot {
  return {
    id: state.id,
    code: state.code,
    nameI18n: state.nameI18n,
    color: state.color ?? null,
    categoryCode: state.category!.code,
    isInitial: state.isInitial,
  };
}
