/** Minimal, consumer-agnostic snapshot of a state machine state. */
export interface ToolsStateMachineStateSnapshot {
  id: string;
  code: string;
  name: string;
  color: string | null;
  /** Code of the state's category, the vocabulary consumer code filters and reasons with. */
  categoryCode: string;
  isInitial: boolean;
}
