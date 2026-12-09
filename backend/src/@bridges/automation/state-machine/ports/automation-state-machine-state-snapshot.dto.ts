/** Minimal, consumer-agnostic snapshot of a state machine state. */
export interface AutomationStateMachineStateSnapshot {
  id: string;
  code: string;
  /** Name per locale; resolve the one to show with the caller's language. */
  nameI18n: Record<string, string>;
  color: string | null;
  /** Code of the state's category, the vocabulary consumer code filters and reasons with. */
  categoryCode: string;
  isInitial: boolean;
}
