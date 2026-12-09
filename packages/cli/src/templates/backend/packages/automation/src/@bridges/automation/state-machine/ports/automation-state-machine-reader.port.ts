/** Open-host supplier-territory read port: resolves a state by the consumer's own vocabulary. */
import type { AutomationStateMachineStateSnapshot } from './automation-state-machine-state-snapshot.dto.js';

export interface IAutomationStateMachineReader {
  /**
   * Resolves a state of the machine of `entityType` + `field` by code, or `null` when the machine or
   * the state is absent.
   *
   * @rule BR-AUTOMATION-STATE-MACHINE-009
   */
  findStateByCode(
    entityType: string,
    field: string,
    code: string,
  ): Promise<AutomationStateMachineStateSnapshot | null>;
}
