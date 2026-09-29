/** Open-host supplier-territory read port: resolves a state by the consumer's own vocabulary. */
import type { ToolsStateMachineStateSnapshot } from './tools-state-machine-state-snapshot.dto.js';

export interface IToolsStateMachineReader {
  /** Resolves a state of `entityType` by code, or `null` when the machine or the state is absent. */
  findStateByCode(entityType: string, code: string): Promise<ToolsStateMachineStateSnapshot | null>;
}
