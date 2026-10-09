/**
 * Supplier-side write port: lets any consuming BC self-register itself as a
 * custom-field-capable aggregate in `tools`' curated `ToolsCustomFieldEntity`
 * registry, instead of a human hand-maintaining a key-value catalog entry
 * (remodel-custom-field-group-association, design.md D5 amendment — being
 * custom-field-capable is a CODE property: the values table and its
 * create/find/submit endpoints are generated for the consumer, so the
 * registry SHOULD be populated by the consumer's own boot, not curated at
 * runtime).
 *
 * Write port: the consumer (e.g. `iam`) has no domain vocabulary of its own
 * for "custom-field entity registration" — it relays two primitives that
 * semantically belong to `tools`. No upstream `*Input` type is reused
 * verbatim here (unlike `IToolsKeyValueSeeder` / `ToolsCreateKeyValueInput`)
 * because the full `ToolsCreateCustomFieldEntityInput` also carries `id` and
 * `isActive`, both of which are exclusively `tools`-owned (see semantics
 * below) — wrapping just `entityType`/`label` in a hand-picked shape avoids
 * leaking those two supplier-owned fields into the consumer's call site.
 *
 * Port lives under `@bridges/tools/custom-field-entity/ports/` (supplier
 * territory) — write ports live in the supplier's territory per the cross-BC
 * ports skill.
 *
 * Registration semantics — ENSURE EXISTENCE, NEVER OWN `isActive`:
 * find by `entityType`; if missing, create `{ entityType, label,
 * isActive: true }`; if present, update `label` only when it changed —
 * `isActive` is NEVER written by a registration call. `isActive` is
 * operator-owned: a human deactivating an entry via this module's admin
 * screen MUST survive every reboot of the registering BC. Idempotent
 * find-then-create (mirrors `CommonLangSeeder`'s pattern for an aggregate
 * with no generated `upsert` operation).
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`.
 */
import type { IToolsCustomFieldValueRepository } from '@bridges/tools/custom-field/ports/index.js';

export interface IToolsCustomFieldEntityRegistrar {
  /**
   * `valueRepository` is the module's generated value repository: `tools` keeps it in memory and
   * reads/writes the entity's values through it (`IToolsCustomFieldValueStore`). It is the only
   * way `tools` reaches a consumer's satellite table, so an entityType registered without one
   * cannot store values.
   */
  register(
    entityType: string,
    label: string | null,
    valueRepository: IToolsCustomFieldValueRepository,
  ): Promise<void>;
}
