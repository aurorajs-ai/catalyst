import type { ToolsStateMachineState } from '@api/graphql.js';
import type { ToolsStateMachineStateSnapshot } from '../ports/index.js';

/**
 * Maps a generated state to the port snapshot. Callers must have asked for
 * `relations: { category: true }`; a state always has its category (FK), so a missing relation is a
 * wiring defect and fails loudly here instead of yielding an empty category code.
 */
export function toToolsStateMachineStateSnapshot(
  state: ToolsStateMachineState,
): ToolsStateMachineStateSnapshot {
  return {
    id: state.id,
    code: state.code,
    name: state.name,
    color: state.color ?? null,
    categoryCode: state.category!.code,
    isInitial: state.isInitial,
  };
}
