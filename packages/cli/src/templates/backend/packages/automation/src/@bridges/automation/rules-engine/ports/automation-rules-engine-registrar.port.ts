/**
 * Open-host supplier-territory write port: a consumer registers its entity, fields and actions (and
 * any new operator) at boot.
 *
 * Platform-capability port (see the cross-BC ports skill, "Port variants"): `automation` publishes the
 * one contract every consuming BC injects through `AUTOMATION_RULES_ENGINE_REGISTRAR`.
 *
 * Semantics of `registerEntity` and `registerOperator`:
 * - The declaration is validated before any write; a malformed one, or a second registration of the
 *   same `entityType` or operator code in the process, throws naming the offending entry.
 * - The catalog is ensured on EVERY boot: rows are found by code and created when missing, in one
 *   transaction. An existing row is NEVER updated or deleted, so a client-edited label survives and
 *   a code dropped from the declaration stays in the catalog.
 * - The implementations (resolvers, handlers, operator functions) live in memory, keyed by code.
 */
import type {
  AutomationRulesEngineEntityDeclaration,
  AutomationRulesEngineItem,
  AutomationRulesEngineOperatorDeclaration,
} from './automation-rules-engine-declaration.dto.js';

export interface IAutomationRulesEngineRegistrar {
  registerEntity<TItem extends AutomationRulesEngineItem>(
    declaration: AutomationRulesEngineEntityDeclaration<TItem>,
  ): Promise<void>;

  registerOperator(declaration: AutomationRulesEngineOperatorDeclaration): Promise<void>;
}
