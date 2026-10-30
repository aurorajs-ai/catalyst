/**
 * Open-host supplier-territory write port: a consumer registers its state machine at boot.
 *
 * Platform-capability port (see the cross-BC ports skill, "Port variants"): `automation` publishes the
 * one contract every consuming BC injects through `AUTOMATION_STATE_MACHINE_REGISTRAR`.
 *
 * Semantics of `register`:
 * - Ensure on EVERY boot: the machine, each declared category and each declared minimum state are
 *   found by code and created when missing. An existing row is NEVER updated: label, name, color
 *   and sort are client-owned once the row exists. A minimum state created on a later boot is
 *   created not initial, so the one-initial invariant holds.
 * - Seed once: `initialConfiguration` is written only when the machine did not exist before the
 *   call, in one transaction with the rest of the registration.
 * - The declaration is validated before any write; a malformed one throws naming the machine and
 *   the offending entry and writes nothing.
 */
import type { AutomationStateMachineDeclaration } from './automation-state-machine-declaration.dto.js';

export interface IAutomationStateMachineRegistrar {
  register(declaration: AutomationStateMachineDeclaration): Promise<void>;
}
