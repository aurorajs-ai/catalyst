## Why

The custom-field definitions READ contract lives today in `@bridges/iam/custom-field/` — **consumer territory for a consumer that no longer exists**. The `iam/tag` custom-fields pilot was reverted (`2293e06d`, completed by `a195a0be`), and it took both consuming handlers with it. What survived is the supplier-side machinery: the adapter under `@bridges/tools/custom-field/adapters/` with its spec, the port + token filed under `iam`, the bridge provider, and the `bridges.module.ts` wiring. The result is a contract named after, and filed under, a bounded context that no longer touches it.

Two things follow from that.

**The placement is now plainly wrong.** Nothing in the interface is `iam`-specific — `entityType` is a parameter on all three methods, and the DTO is the minimal snapshot ANY entity type needs. The only `iam` coupling was ever the *placement* of the port file and the `IAM_`/`Iam` naming. With the consumer gone, even the historical justification for consumer-side ownership (an ACL projecting a consumer-shaped DTO) is gone: there is no consumer to shape it for.

**The original O(N) argument survives the revert undiminished.** Whoever adopts custom fields next would have to either import from a foreign BC's territory or hand-write a byte-identical port + token + bridge provider under their own `@bridges/<bc>/`, plus edit the hand-written `bridges.module.ts` composition root. That is per-adopter ceremony for a contract the supplier (`tools`, a platform-capability BC) already owns end to end.

Publishing the contract as an **open-host supplier port** — in `tools` territory, behind a single stable token — fixes the naming lie today and collapses the Nth adoption to "inject an existing token": zero new bridge artifacts, zero composition-root churn. It also stabilizes the token the future CLI capability (`customFields: true` in a consumer YAML) will generate against.

**Stated plainly: this change ships a port with zero consumers.** That is deliberate, and it is the smaller of the two honest options — the alternative is deleting a tested adapter and its spec, then rewriting both when an adopter appears. What this change does NOT do is pretend the contract is validated by use: the only behavioral guard is the adapter spec.

## What Changes

- **NEW supplier-territory port** under `@bridges/tools/custom-field/ports/`: interface `IToolsCustomFieldDefinitionReader` with the same three methods (`resolveDefinition(definitionId, entityType)`, `listRequiredDefinitions(entityType)`, `listActiveOptionIds(definitionId)`), DTO renamed `ToolsCustomFieldDefinitionSnapshot` (same fields: `id`, `key`, `type`, `scale`, `required`, `searchable`, `filterable`, `labelI18n`), token `TOOLS_CUSTOM_FIELD_DEFINITION_READER` (`Symbol`), + ports barrel.
- **Adapter re-targeted**: `ToolsCustomFieldDefinitionReaderAdapter` (same file path, same `ToolsModule` registration) now `implements IToolsCustomFieldDefinitionReader`. Method bodies byte-for-byte unchanged — fail-closed semantics preserved (`NotFoundException` on missing / soft-deleted / not-associated; plain `contains` on `entityTypes`, no `IS NULL OR` branch).
- **REMOVED** (**BREAKING** for the internal bridge surface, no runtime behavior change): the consumer-side slice `@bridges/iam/custom-field/` (port + token + barrels) and the bridge provider `@bridges/providers/iam-custom-field-definition-reader.bridge.ts`. Replaced by `@bridges/providers/tools-custom-field-definition-reader.bridge.ts` (`provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useExisting: ToolsCustomFieldDefinitionReaderAdapter`); `bridges.module.ts` swaps the provider entry and the exported Symbol.
- **NO consumer migration.** The two `iam/tag` handlers this change originally migrated no longer exist. After the swap, the only references to the token are the bridge provider and `bridges.module.ts` — which is what "published contract, no adopter yet" looks like.
- **Port JSDoc rewritten to stand alone.** The current port is documented from the consumer's point of view and cites tasks of an archived change (`task 5.14/5.15`, `FIX F3`). The supplier-side port documents the contract itself: what each method guarantees and what it rejects, with no pointer into a change nobody will open.
- **GOVERNANCE (docs only, part of this change)**:
  - Delta spec for capability `cross-bc-ports` adding a **platform-capability port** variant — a platform BC (e.g. `tools`) MAY publish a supplier-territory READ port consumed by any BC via token, when the contract is consumer-agnostic (`entityType` parameterized) and the BC is a platform capability. Precedents: `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` (write port, supplier territory) and `TOOLS_KEY_VALUE_CONFIG` (key-value platform port). **This artifact needs no rewrite: it never referenced the pilot's consumers.**
  - Update the `catalyst-cross-bounded-context-ports` SKILL.md decision tree with this third variant.
  - Nuance case 1 of `blueprint/harness-rules/bridges.md` (HR-BRIDGES-001) — an **additive clarification, NOT a derogation**: the blocking core (everything under `@bridges/`, no `@app→@app` imports, the lintable rule) is untouched; only case-1 guidance gains the platform-capability read-port variant.
- **NO runtime behavior change**: the surviving custom-field specs must stay green. This is a contract relocation + governance update, not a semantics change.

## Capabilities

### New Capabilities

_None._ The reader's runtime behavior already exists and is unchanged; only its port placement and governance move.

### Modified Capabilities

- `cross-bc-ports`: adds a new **platform-capability port** variant to the placement rule. Today the spec documents only the consumer-side placement (port MUST live in `@bridges/<consumer-bc>/…`) and the supplier-territory **write**-port variant is documented in the skill but not the spec. The delta adds a supplier-territory **read**-port variant scoped to platform-capability BCs with a consumer-agnostic contract.

## Business rules affected

- **BR-TOOLS-CUSTOM-FIELD-001** — `mantiene`. Untouched; the immutable-key invariant lives in `@app/tools/custom-field-definition`, outside this change's surface.
- **BR-TOOLS-CUSTOM-FIELD-004** — `mantiene`. Its fail-closed (`contains`, no `IS NULL OR`) invariant is preserved verbatim in the adapter. `### Implementa` cites the adapter file by `file:line` — the path stays stable, but line numbers may shift when the `implements` clause and DTO type rename; declare a post-archive `Implementa` line-pointer refresh, no rule-body change.

**BR-TOOLS-CUSTOM-FIELD-002 and -003 no longer exist.** Both were deleted from the catalog in `a195a0be` when the pilot they described was reverted: -002 governed value rounding in the `iam/tag` submit handler, -003 permission inheritance in the `@api/iam/tag` controllers. Neither has a surface in this change. An earlier revision of this proposal declared them `mantiene` — that declaration is void, not carried forward.

No new rules. No derogations.

## Harness rules applicable

- **HR-BRIDGES-001** (`blocking`, `@bridges/**`) — **COMPLY**. Every artifact (new supplier-territory port + token, re-targeted adapter, new bridge provider, removed consumer slice) stays under `@bridges/`; no `@app→@app` import is introduced. The change ADDS a platform-capability variant to case-1 *guidance* — an additive clarification, not a derogation: the enunciado, the `@app→@app` lintable core, and every existing case result are unchanged.
- **HR-BARRELS-002** (`blocking`, `@bridges/**`) — **COMPLY**. The new port/token surface is exposed through the module barrel and the adapter through its `adapters/` sub-barrel.
- **HR-BARRELS-001** (`informational`, `@bridges/**`, `@app/**`) — **COMPLY**. The adapter imports its contract via the `@bridges/tools/custom-field` barrel, not a deep path.
- **HR-ACL-001** (`blocking`, `@bridges/**`, `@app/**`) — **COMPLY**. The DTO reuses the canonical `ToolsCustomFieldDefinitionTypeEnum` from `@api/graphql`; no `as unknown as` double cast is introduced.
- **HR-PORTS-001** (`blocking`) — **N/A**. It governs the `@aurora ↔ app` cross-layer boundary. This change lives entirely on the BC↔BC boundary, which is HR-BRIDGES-001's territory. Same dependency-inversion mechanics, different frontier.
- **HR-CODEGEN-001** (`blocking`, `@app/**`, `@api/**`) — **N/A** for the relocation: no file under `@app/` or `@api/` is touched by it. (The branch's first commit, `ed33d518`, edits generated `@api/tools` DTO *descriptions* — the sanctioned edit-the-generated path, not a reconciliation.)
- **HR-MODES-001** (`informational`, `@app/**`) — **COMPLY**. Framework-mode work materialized in `@bridges/`: a reusable contract published for future adopters, which this mode explicitly sanctions.

## Impact

- **Backend `@bridges/`**: new `tools/custom-field/ports/` (port + token + barrel) and `tools/custom-field/index.ts` module barrel; adapter `implements` clause + imports change; new `providers/tools-custom-field-definition-reader.bridge.ts`; removed `iam/custom-field/` slice + `providers/iam-custom-field-definition-reader.bridge.ts`; `bridges.module.ts` provider + export swap; `providers/index.ts` barrel swap.
- **Backend `@app/` and `@api/`**: untouched by the relocation.
- **Tests**: the adapter spec updates its mocked interface type / imports (mechanical); assertions unchanged, including the array-contains / no-`IS NULL OR` assertion that guards BR-TOOLS-CUSTOM-FIELD-004. The surviving `tools` custom-field specs must stay green.
- **Docs / governance**: `openspec/specs/cross-bc-ports/spec.md` (via the existing delta), `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`, `blueprint/harness-rules/bridges.md` (case-1 clarification; `pnpm hr:generate` to regenerate the index).
- **Business-rules catalog**: post-archive `Implementa` line-pointer refresh for BR-TOOLS-CUSTOM-FIELD-004 only.
- **CLI scaffold mirror**: if any mirrored file changes (`blueprint/**`, `docs/**`), run `node scripts/packager/publish.mjs` and commit the result — the pre-commit hook regenerates catalog indexes but does NOT sync the mirror, and CI's drift check fails otherwise.
- **No API, GraphQL, DB, or runtime-behavior impact.** No consumer references the old token: after this change the reader is a published contract awaiting its first adopter.
