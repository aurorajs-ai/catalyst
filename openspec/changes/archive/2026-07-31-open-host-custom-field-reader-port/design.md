## Context

The custom-field definitions READ contract exists today as a **consumer-side** cross-BC port, following the canonical read-port variant of `catalyst-cross-bounded-context-ports`:

- Port + token + barrel in the consumer's territory: `@bridges/iam/custom-field/ports/iam-custom-field-definition-reader.{port,token}.ts` — `interface IIamCustomFieldDefinitionReader`, DTO `IamCustomFieldDefinition`, token `IAM_CUSTOM_FIELD_DEFINITION_READER`.
- Adapter in the supplier's territory: `@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts` — `ToolsCustomFieldDefinitionReaderAdapter implements IIamCustomFieldDefinitionReader`, registered in `ToolsModule` (zero-leak variant), mapped to the token in `BridgesModule` via `useExisting`.
- Bridge provider: `@bridges/providers/iam-custom-field-definition-reader.bridge.ts`.

**What changed since this design was first written:** the `iam/tag` pilot was reverted (`2293e06d`, completed by `a195a0be`). Both consuming handlers — `get-custom-field-values` and `submit-custom-field-values` — are gone, along with their specs and the values table. The port therefore has **zero consumers**: a repo-wide grep for `IAM_CUSTOM_FIELD_DEFINITION_READER` returns only the bridge provider and `bridges.module.ts`, i.e. the wiring that publishes it and nothing that injects it.

The contract is **already fully generic**: all three methods (`resolveDefinition(definitionId, entityType)`, `listRequiredDefinitions(entityType)`, `listActiveOptionIds(definitionId)`) take `entityType` as a parameter. Nothing in the interface, the DTO, or the adapter is `iam`-specific — the only `iam` coupling is the *placement* of the port file in `@bridges/iam/` and the `IAM_`/`Iam` naming. After the revert that placement is not merely suboptimal, it is factually wrong: it files a contract under a consumer that does not exist.

Constraint: this is a Framework-mode change in a core BC. No runtime behavior may change — the surviving `tools` custom-field specs, and the adapter spec in particular, are the regression contract.

## Goals / Non-Goals

**Goals:**

- Relocate the READ contract to the supplier's territory as an **open-host port** so any BC adopts custom fields by injecting one stable token, with zero new bridge artifacts and zero edits to the hand-written `bridges.module.ts` composition root for the Nth adopter.
- Remove the `@bridges/iam/custom-field/` slice, whose name asserts an ownership that no longer exists.
- Preserve behavior byte-for-byte: same three methods, same DTO fields, same fail-closed semantics (`NotFoundException` on missing / soft-deleted / not-associated; plain `contains` on `entityTypes`, no `IS NULL OR` branch).
- Update governance (spec delta + skill + HR case-1 clarification) so the new variant is a sanctioned, discoverable pattern rather than a one-off.

**Non-Goals:**

- **Re-introducing a consumer.** Rebuilding a custom-fields pilot is a separate change, and it should start by understanding why the last one was reverted. This change deliberately leaves the port without an adopter.
- Implementing the future CLI capability (`customFields: true` in a consumer YAML). This change only *unblocks* it by stabilizing the token; the generator work is separate.
- Migrating peer-to-peer (non-platform) cross-BC read ports to supplier territory. Those keep the consumer-side ACL read-port variant; this variant is scoped to platform-capability BCs.
- Converting write ports or the key-value ports (already supplier-territory).

## Decisions

### D1 — Supplier-territory read port (open-host), not consumer-territory

Move the port to `@bridges/tools/custom-field/ports/` with interface `IToolsCustomFieldDefinitionReader`, DTO `ToolsCustomFieldDefinitionSnapshot` (same fields: `id`, `key`, `type`, `scale`, `required`, `searchable`, `filterable`, `labelI18n`), and token `TOOLS_CUSTOM_FIELD_DEFINITION_READER`.

**Rationale.** The `catalyst-cross-bounded-context-ports` skill's placement rule is "the port lives where its DTO lives", and the consumer-territory read-port variant assumes the consumer owns a projected, consumer-shaped DTO (ACL value). Here the DTO is *consumer-agnostic*: the minimal snapshot ANY entity type needs, parameterized by `entityType`. When the projection is not consumer-specific and the supplier is a platform-capability BC, the contract is naturally owned by the supplier — the open-host / published-language shape. The supplier owns the contract's evolution and the token is stable across all adopters.

**Alternative considered — keep it in `@bridges/iam/`.** Rejected outright now: it names a consumer that does not exist. Any future adopter would import its contract from an unrelated BC's territory.

**Alternative considered — delete the reader entirely (YAGNI).** Rejected, but it is the serious competing option and deserves the reasoning. Deleting means discarding a working adapter, its spec, and the fail-closed semantics that BR-TOOLS-CUSTOM-FIELD-004 documents — then rewriting all of it when an adopter appears, most likely less carefully. The retention cost is one small file tree under `@bridges/` and one spec that runs in milliseconds. The deletion cost is losing a tested implementation of a non-obvious invariant. Retention wins on asymmetry, not on optimism.

**Alternative considered — a shared consumer-neutral `@bridges/shared/`.** Rejected: no such territory exists in the convention, and it would orphan the contract from its owning BC.

**Precedents in-repo** (both supplier-territory platform ports): `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` (write port) and `TOOLS_KEY_VALUE_CONFIG`.

### D2 — Adapter stays put, only re-targets its interface

`ToolsCustomFieldDefinitionReaderAdapter` keeps its file path (`@bridges/tools/custom-field/adapters/`) and its `ToolsModule` registration (zero-leak variant, unchanged). Only its `implements` clause changes (`IToolsCustomFieldDefinitionReader`) and its return type imports point at the new DTO name. All method bodies — including the explicit `deletedAt` guards and the `{ contains: entityType }` association check with **no `IS NULL OR` branch** — are preserved verbatim.

This keeps **BR-TOOLS-CUSTOM-FIELD-004** intact (`mantiene`): its fail-closed invariant lives in these exact method bodies. The `### Implementa` pointers cite this file by `file:line`; the path is stable but the `implements`/DTO rename may shift line numbers, so a post-archive `Implementa` line-pointer refresh is scheduled (rule body unchanged).

### D3 — Bridge provider replaced, `bridges.module.ts` swapped in lockstep

Remove `@bridges/providers/iam-custom-field-definition-reader.bridge.ts`; add `@bridges/providers/tools-custom-field-definition-reader.bridge.ts` (`provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useExisting: ToolsCustomFieldDefinitionReaderAdapter`). In `bridges.module.ts`: swap the imported token symbol, the provider entry in `providers[]`, and the exported symbol in `exports[]`. In `@bridges/providers/index.ts`: swap the barrel re-export.

With no consumers left, the swap is confined to these wiring files — the removal of `@bridges/iam/custom-field/` leaves no dangling reference, verified by a repo-wide grep for the three old identifiers returning zero hits.

### D4 — The port ships with no consumer, and that is stated, not hidden

This change publishes a contract nobody injects yet. Two consequences are accepted deliberately:

1. **The contract is not validated by use.** Only the adapter spec exercises it. A design flaw that would surface on real adoption (a missing method, an awkward signature) will not surface here. Mitigation is honesty, not ceremony: the proposal says so in its own words, so the first adopter treats the contract as a starting point rather than a proven interface.
2. **Nothing forces the wiring to stay correct.** With no consumer injecting the token, a future refactor could break the `useExisting` mapping and no test would fail. The adapter spec tests the class directly, not its resolution through DI.

The alternative — a synthetic consumer or a DI-resolution test written purely to have a caller — was rejected: a test whose only purpose is to make an unused thing look used is exactly the tautological coverage the project's verification gate exists to catch.

### D5 — Publish all three methods, not just the proven one

`listRequiredDefinitions` and `listActiveOptionIds` were added for the reverted pilot's value-submission boundary; only `resolveDefinition` has an obvious use for a hypothetical read-only adopter. Trimming the contract to one method was considered and rejected: all three are implemented, tested, and consumer-agnostic, and the submission boundary is precisely what the next adopter will need to rebuild. Removing them now would mean deleting working code in order to re-derive it later. They ship.

### D6 — Governance: additive clarification, explicitly NOT a derogation of HR-BRIDGES-001

**HR-BRIDGES-001** (`blocking`, `@bridges/**`) — **COMPLY**. All artifacts stay under `@bridges/`; no `@app→@app` import is introduced; the lintable core is untouched. The rule file `blueprint/harness-rules/bridges.md` gains a platform-capability read-port variant on case 1's *guidance*.

This is deliberately framed as an **additive clarification, not a `DEROGATE`**: the harness-rules-guard convention forbids editing the `### Casos exhaustivos` matrix *results* in place, because that would silently invalidate past citations. Nothing case 1 already permits changes — a consumer-territory read port still belongs in consumer territory. We ADD a sanctioned variant alongside it. The enunciado, the `@app→@app` lintable regex, and every existing case result remain valid, so no identifier is retired and no new HR id is minted.

Implementation note for the applier: keep the edit strictly additive. If the harness-rules content-guard or `pnpm hr:validate` flags it as a semantic change to the matrix, STOP and escalate rather than forcing it — the fallback is the heavier `derogate + new id` path, out of scope as scoped.

The spec delta (capability `cross-bc-ports`) and the skill decision-tree update carry the same variant so the three governance surfaces (normative spec, skill, HR catalog) stay coherent. **The delta spec needs no rewrite**: it was authored around the platform-capability variant and never referenced the pilot's consumers.

### D7 — Test strategy and runner

Runner: `pnpm --filter aurora-back test`, scoped to the touched spec (`npx jest custom-field` from `backend/` runs the whole suite in ~35 s and is the practical gate).

This change writes **no new hand-written business logic** — it relocates a contract and mechanically renames a token/type. TDD's red→green cycle does not apply to a pure rename. The test obligation is **regression, not new coverage**:

- The adapter spec is updated mechanically (mock token/type rename); its assertions are unchanged and remain the behavioral guard — including the array-contains / no-`IS NULL OR` assertion guarding BR-TOOLS-CUSTOM-FIELD-004.
- The full backend suite must stay green after the port/adapter relocation and again after the `bridges.module.ts` swap.
- A repo-wide grep gate (zero hits for the old identifiers) confirms the consumer-slice removal is complete.
- Because no consumer resolves the token at runtime, the suite alone does NOT prove the DI wiring is correct. Boot the app (or run a DI-compilation check) after the swap — that is the only thing that exercises `useExisting`.

If the applier finds any spec whose assertion depends on the *old identifier string* rather than on behavior, that is a tautology to fix, not to preserve.

## Risks / Trade-offs

- **A published contract with no adopter can rot unnoticed** → Accepted, stated in D4. Cheapest mitigation is the boot/DI check in D7, which catches the wiring failure the test suite cannot.
- **Stale reference to the removed consumer slice** → Mitigation: grep gate for `IAM_CUSTOM_FIELD_DEFINITION_READER`, `IIamCustomFieldDefinitionReader`, `IamCustomFieldDefinition` across `backend/src` before archive; must return zero hits.
- **NestJS DI boot failure if the token swap is partial** (provider registered under one symbol, injected under another) → Mitigation: swap token symbol, provider entry, export, and bridge provider atomically; boot after the swap. Symbol identity is by reference, so a leftover import fails loudly at compile or boot, not silently.
- **HR case-1 edit mis-read as a semantic derogation** → Mitigation: keep the edit strictly additive; if `hr:validate`/content-guard flags it, STOP and escalate (D6).
- **BR `Implementa` line-pointer drift** (BR-004 into the adapter) → Mitigation: no rule *body* changes; post-archive line-pointer refresh scheduled.
- **Naming churn cost** (every `Iam*` identifier → `Tools*`) → Accepted: a one-time rename buys O(1) adoption for every future consumer and a stable token for the CLI capability.

## Migration Plan

1. Create the new supplier-territory port + token + barrel under `@bridges/tools/custom-field/ports/`, and the `@bridges/tools/custom-field/index.ts` module barrel exposing ports + the adapters sub-barrel.
2. Re-target the adapter to `implements IToolsCustomFieldDefinitionReader` and the new DTO; update its spec's mock token/type.
3. Add the new bridge provider; swap `@bridges/providers/index.ts` and `bridges.module.ts` (import, provider, export) in lockstep.
4. Remove `@bridges/iam/custom-field/` and the old bridge provider; run the grep gate.
5. Governance docs: skill decision-tree, `bridges.md` case-1 clarification; `pnpm hr:generate`. (The spec delta is already written.)
6. Run the backend suite and boot the app / run a DI-compilation check.

**Rollback:** a pure relocation with no data or API surface; reverting the commit restores the consumer-side port. No data migration, no forward-only step.

## Open Questions

_None._ The approach, the platform-capability scoping, the "additive clarification, not derogation" framing, and the no-runtime-change constraint were decided and validated before this design. The post-revert scope reduction (no consumer migration, port ships dormant) was decided with the user on 2026-07-31. The only conditional is D6's escalation guard, which is a safeguard, not an open decision.
