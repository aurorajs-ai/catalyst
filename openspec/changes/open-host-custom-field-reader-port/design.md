## Context

The custom-field definitions READ contract exists today as a **consumer-side** cross-BC port, following the canonical read-port variant of `catalyst-cross-bounded-context-ports`:

- Port + token + barrel in the consumer's territory: `@bridges/iam/custom-field/ports/iam-custom-field-definition-reader.{port,token}.ts` — `interface IIamCustomFieldDefinitionReader`, DTO `IamCustomFieldDefinition`, token `IAM_CUSTOM_FIELD_DEFINITION_READER`.
- Adapter in the supplier's territory: `@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts` — `ToolsCustomFieldDefinitionReaderAdapter implements IIamCustomFieldDefinitionReader`, registered in `ToolsModule` (zero-leak variant), mapped to the token in `BridgesModule` via `useExisting`.
- Bridge provider: `@bridges/providers/iam-custom-field-definition-reader.bridge.ts`.
- Consumers: exactly the two hand-written `iam/tag` handlers — `get-custom-field-values` and `submit-custom-field-values` — both injecting the token with `entityType` always `IAM_TAG_ENTITY_TYPE` (`'IamTag'`).

The contract is **already fully generic**: all three methods (`resolveDefinition(definitionId, entityType)`, `listRequiredDefinitions(entityType)`, `listActiveOptionIds(definitionId)`) take `entityType` as a parameter. Nothing in the interface, the DTO, or the adapter is `iam`-specific — the only `iam` coupling is the *placement* of the port file in `@bridges/iam/` and the `IAM_`/`Iam` naming.

Constraint: this is a Framework-mode change in a core BC. No runtime behavior may change — the custom-field suite (19 suites / 130 tests) is the regression contract.

## Goals / Non-Goals

**Goals:**

- Relocate the READ contract to the supplier's territory as an **open-host port** so any BC adopts custom fields by injecting one stable token, with zero new bridge artifacts and zero edits to the hand-written `bridges.module.ts` composition root for the Nth adopter.
- Preserve behavior byte-for-byte: same three methods, same DTO fields, same fail-closed semantics (`NotFoundException` on missing / soft-deleted / not-associated; plain `contains` on `entityTypes`, no `IS NULL OR` branch).
- Update governance (spec delta + skill + HR case-1 clarification) so the new variant is a sanctioned, discoverable pattern rather than a one-off.

**Non-Goals:**

- Implementing the future CLI capability (`customFields: true` in a consumer YAML). This change only *unblocks* it by stabilizing the token; the generator work is a separate change.
- Migrating peer-to-peer (non-platform) cross-BC read ports to supplier territory. Those keep the consumer-side ACL read-port variant; this variant is scoped to platform-capability BCs.
- Any DB, API, GraphQL, or handler-logic change beyond the mechanical token/type swap.
- Converting write ports or the key-value ports (already supplier-territory).

## Decisions

### D1 — Supplier-territory read port (open-host), not consumer-territory

Move the port to `@bridges/tools/custom-field/ports/` with interface `IToolsCustomFieldDefinitionReader`, DTO `ToolsCustomFieldDefinitionSnapshot` (same fields: `id`, `key`, `type`, `scale`, `required`, `searchable`, `filterable`, `labelI18n`), and token `TOOLS_CUSTOM_FIELD_DEFINITION_READER`.

**Rationale.** The `catalyst-cross-bounded-context-ports` skill's placement rule is "the port lives where its DTO lives", and today's read-port variant assumes the consumer owns a projected, consumer-shaped DTO (ACL value). Here the DTO is *consumer-agnostic*: it is the minimal snapshot ANY entity type needs, parameterized by `entityType`. When the projection is not consumer-specific and the supplier is a platform-capability BC, the contract is naturally owned by the supplier — this is the open-host / published-language shape. Placing it in `tools` territory means the token is stable across all adopters and the supplier owns the contract's evolution.

**Alternative considered — keep consumer-side, duplicate per adopter.** Rejected: O(N) byte-identical ports + O(N) bridge providers + O(N) edits to the hand-written `bridges.module.ts`. The contract has no per-consumer projection to justify per-consumer ownership.

**Alternative considered — a shared consumer-neutral port in a `@bridges/shared/`.** Rejected: there is no such territory in the convention, and it would orphan the contract from its owning BC. The supplier BC already owns the adapter and the data; co-locating the port there is the coherent home.

**Precedents in-repo** (both supplier-territory platform ports): `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` (write port, supplier territory, sanctioned by the skill) and `TOOLS_KEY_VALUE_CONFIG` (key-value platform port injected by any BC).

### D2 — Adapter stays put, only re-targets its interface

`ToolsCustomFieldDefinitionReaderAdapter` keeps its file path (`@bridges/tools/custom-field/adapters/`) and its `ToolsModule` registration (zero-leak variant, unchanged). Only its `implements` clause changes (`IToolsCustomFieldDefinitionReader`) and its return type imports point at the new DTO name. All method bodies — including the explicit `deletedAt` guards and the `{ contains: entityType }` association check with **no `IS NULL OR` branch** — are preserved verbatim.

This keeps **BR-TOOLS-CUSTOM-FIELD-004** intact (`mantiene`): its fail-closed invariant lives in these exact method bodies. The `### Implementa` pointers cite this file by `file:line`; the path is stable but the `implements`/DTO rename may shift line numbers, so a post-archive `Implementa` line-pointer refresh is scheduled (rule body unchanged).

### D3 — Bridge provider replaced, `bridges.module.ts` swapped in lockstep

Remove `@bridges/providers/iam-custom-field-definition-reader.bridge.ts`; add `@bridges/providers/tools-custom-field-definition-reader.bridge.ts` (`provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useExisting: ToolsCustomFieldDefinitionReaderAdapter`). In `bridges.module.ts`: swap the imported token symbol, the provider entry in `providers[]`, and the exported symbol in `exports[]`. In `@bridges/providers/index.ts`: swap the barrel re-export.

The removed consumer slice `@bridges/iam/custom-field/` (port + token + `ports/index.ts` + top-level `index.ts`) leaves no dangling references once `bridges.module.ts` and the two handlers are migrated — verified by a repo-wide grep for `IAM_CUSTOM_FIELD_DEFINITION_READER` / `IIamCustomFieldDefinitionReader` / `IamCustomFieldDefinition` returning zero hits after migration.

### D4 — Consumer migration is a mechanical rename

The two `iam/tag` handlers (and `route-custom-field-value-to-column.ts` if it imports the DTO type) swap: `@Inject(IAM_CUSTOM_FIELD_DEFINITION_READER)` → `@Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)`, `IIamCustomFieldDefinitionReader` → `IToolsCustomFieldDefinitionReader`, imported from `@bridges/tools/custom-field` (barrel — **HR-BARRELS-001/002 COMPLY**). No handler logic changes.

**BR-TOOLS-CUSTOM-FIELD-002** stays intact (`mantiene`); its `### Implementa` pointers into the submit handler may shift lines — post-archive refresh scheduled.

### D5 — Governance: additive clarification, explicitly NOT a derogation of HR-BRIDGES-001

**HR-BRIDGES-001** (`blocking`, `@bridges/**`) — **COMPLY**. All artifacts stay under `@bridges/`; no `@app→@app` import is introduced; the lintable core is untouched. The rule file `cliter/harness-rules/bridges.md` gains a platform-capability read-port variant on case 1's *guidance*.

This is deliberately framed as an **additive clarification, not a `DEROGATE`**, for a specific reason: the harness-rules-guard convention forbids editing the `### Casos exhaustivos` matrix *results* in place, because that would silently invalidate past citations. Here nothing that case 1 already permits is changed — a consumer-territory read port still belongs in consumer territory. We ADD a sanctioned variant (platform-capability supplier-territory read port) alongside it. The enunciado, the `@app→@app` lintable regex, and every existing case result remain valid, so no identifier is retired and no new HR id is minted.

Implementation note for the applier: keep the edit strictly additive (a new note/row clarifying the platform-capability variant); if the harness-rules content-guard or `pnpm hr:validate` flags the edit as a semantic change to the matrix, STOP and escalate rather than forcing it — the fallback would be the heavier `derogate + new id` path, which is out of scope for this change as scoped.

The spec delta (capability `cross-bc-ports`) and the skill decision-tree update carry the same variant so the three governance surfaces (normative spec, skill, HR catalog) stay coherent.

### D6 — Test strategy and runner

Runner: `pnpm --filter aurora-back test` (scope to the touched files: the adapter spec and the two handler specs, e.g. `--filter aurora-back test -- custom-field` or the individual spec paths).

This change writes **no new hand-written business logic** — it relocates a contract and mechanically renames a token/type. TDD's red→green cycle does not apply to a pure rename (there is no new behavior to drive a failing test). The test obligation is therefore **regression, not new coverage**:

- The existing adapter spec and the two handler specs are updated mechanically (mock token/type rename); their assertions are unchanged — they remain the behavioral guard.
- The whole custom-field suite (19 suites / 130 tests) MUST stay green after each step. Run it after the port/adapter relocation, after the `bridges.module.ts` swap, and after the consumer migration.
- A repo-wide grep gate (zero hits for the old identifiers) confirms the consumer-slice removal is complete.

If the applier finds any spec whose assertion depends on the *old identifier string* rather than on behavior, that is a tautology to fix, not to preserve.

## Risks / Trade-offs

- **Stale reference to the removed consumer slice** → Mitigation: grep gate for `IAM_CUSTOM_FIELD_DEFINITION_READER`, `IIamCustomFieldDefinitionReader`, `IamCustomFieldDefinition` across `backend/src` before archive; must return zero hits. `bridges.module.ts` and the two handlers are migrated in the same change.
- **NestJS DI boot failure if the token swap is partial** (provider registered under one symbol, injected under another) → Mitigation: swap token symbol, provider entry, export, bridge provider, and both consumers atomically; run the app boot / suite after the swap. Symbol identity is by reference, so a leftover import of the old symbol fails loudly at compile or boot, not silently.
- **HR case-1 edit mis-read as a semantic derogation** (convention forbids in-place `Casos exhaustivos` result edits) → Mitigation: keep the edit strictly additive (new variant note, existing results untouched); if `hr:validate`/content-guard flags it, STOP and escalate (D5) rather than forcing a derogation this change is not scoped for.
- **BR `Implementa` line-pointer drift** (BR-002 into the submit handler, BR-004 into the adapter) → Mitigation: no rule *body* changes; schedule a post-archive `Implementa` line-pointer refresh task (both declared `mantiene`).
- **Naming churn cost** (every `Iam*` identifier → `Tools*`) → Accepted trade-off: the one-time rename buys O(1) adoption for every future consumer and a stable token for the CLI capability.

## Migration Plan

1. Create the new supplier-territory port + token + barrel under `@bridges/tools/custom-field/ports/` (DTO `ToolsCustomFieldDefinitionSnapshot`, interface `IToolsCustomFieldDefinitionReader`, token `TOOLS_CUSTOM_FIELD_DEFINITION_READER`), and the `@bridges/tools/custom-field/index.ts` barrel exposing ports + adapters sub-barrel.
2. Re-target the adapter to `implements IToolsCustomFieldDefinitionReader` and the new DTO; update its spec's mock token/type.
3. Add the new bridge provider; swap `@bridges/providers/index.ts` and `bridges.module.ts` (import, provider, export) in lockstep.
4. Migrate the two `iam/tag` handlers (+ specs, + `route-custom-field-value-to-column.ts` if it imports the DTO).
5. Remove `@bridges/iam/custom-field/` and the old bridge provider; run the grep gate.
6. Governance docs: spec delta, skill decision-tree, `bridges.md` case-1 clarification; `pnpm hr:generate`.
7. Run the custom-field suite (must be green).

**Rollback:** the change is a pure relocation with no data or API surface; reverting the commit restores the consumer-side port. No data migration, no forward-only step.

## Open Questions

_None._ The approach, the platform-capability scoping, the "additive clarification, not derogation" framing, and the no-runtime-change constraint were decided and validated before this design. The only conditional is D5's escalation guard, which is a safeguard, not an open decision.
