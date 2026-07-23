## Why

The custom-field definitions READ contract lives today as a **consumer-side** port (`IIamCustomFieldDefinitionReader` under `@bridges/iam/custom-field/`), even though it is already fully generic: `entityType` is a parameter on every method — nothing about the contract is `iam`-specific. As written, the Nth bounded context that wants to adopt custom fields would have to hand-write a byte-identical port + token + bridge provider under its own `@bridges/<bc>/` territory, plus edit the hand-written `bridges.module.ts` composition root each time. That is O(N) ceremony for a contract the supplier (`tools`, a platform capability BC) already owns end-to-end.

Publishing the contract as an **open-host supplier port** (in `tools` territory, injected by a single stable token) collapses the Nth adoption to "inject an existing token" — zero new bridge artifacts, zero shared-file churn — and unblocks the future CLI capability (`customFields: true` in a consumer YAML emitting the values table + handlers + seeder against one stable token).

## What Changes

- **NEW supplier-territory read port** under `@bridges/tools/custom-field/ports/`: interface `IToolsCustomFieldDefinitionReader` with the same three methods (`resolveDefinition(definitionId, entityType)`, `listRequiredDefinitions(entityType)`, `listActiveOptionIds(definitionId)`), DTO renamed `ToolsCustomFieldDefinitionSnapshot` (same fields: `id`, `key`, `type`, `scale`, `required`, `searchable`, `filterable`, `labelI18n`), token `TOOLS_CUSTOM_FIELD_DEFINITION_READER` (`Symbol`), + ports barrel.
- **Adapter re-targeted**: `ToolsCustomFieldDefinitionReaderAdapter` (same file path `@bridges/tools/custom-field/adapters/`) now `implements IToolsCustomFieldDefinitionReader`. Behavior is byte-for-byte unchanged — fail-closed semantics preserved (`NotFoundException` on missing / soft-deleted / not-associated; plain `contains` on `entityTypes`, no `IS NULL OR` branch).
- **Consumers migrated**: the two `iam/tag` handlers (`get-custom-field-values`, `submit-custom-field-values`) inject `TOOLS_CUSTOM_FIELD_DEFINITION_READER` and type against `IToolsCustomFieldDefinitionReader`. Their `.spec.ts` files swap the mock token/type (mechanical rename — assertions unchanged).
- **REMOVED** (**BREAKING** for the internal bridge surface, no runtime behavior change): the entire consumer-side slice `@bridges/iam/custom-field/` (port + token + barrels) and the bridge provider `@bridges/providers/iam-custom-field-definition-reader.bridge.ts`. Replaced by a NEW provider `@bridges/providers/tools-custom-field-definition-reader.bridge.ts` (`provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useExisting: ToolsCustomFieldDefinitionReaderAdapter`); `bridges.module.ts` swaps the provider entry and the exported Symbol.
- **GOVERNANCE (docs only, part of this change)**:
  - Delta spec for capability `cross-bc-ports` adding a **platform-capability port** variant — a platform BC (e.g. `tools`) MAY publish a supplier-territory READ port consumed by any BC via token, when the contract is consumer-agnostic (`entityType` parameterized) and the BC is a platform capability. Precedents: `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` (write port, supplier territory) and `TOOLS_KEY_VALUE_CONFIG` (key-value platform port).
  - Update the `catalyst-cross-bounded-context-ports` SKILL.md decision tree with this third variant.
  - Nuance case 1 of `cliter/harness-rules/bridges.md` (HR-BRIDGES-001) — an **additive clarification, NOT a derogation**: the blocking core (everything under `@bridges/`, no `@app→@app` imports, the lintable rule) is untouched; only case-1 guidance gains the platform-capability read-port variant.
- **NO runtime behavior change**: the custom-field suite (19 suites / 130 tests) must stay green. This is a contract relocation + governance update, not a semantics change.

## Capabilities

### New Capabilities

_None._ The reader's runtime behavior already exists and is unchanged; only its port placement and governance move.

### Modified Capabilities

- `cross-bc-ports`: adds a new **platform-capability port** variant to the placement rule. Today the spec documents only the consumer-side placement (port MUST live in `@bridges/<consumer-bc>/…`) and the supplier-territory **write**-port variant is documented in the skill but not the spec. The delta adds a supplier-territory **read**-port variant scoped to platform-capability BCs with a consumer-agnostic contract.

## Business rules affected

- **BR-TOOLS-CUSTOM-FIELD-001** — `mantiene`. Untouched; the immutable-key invariant lives in `@app/tools/custom-field-definition`, outside this change's surface.
- **BR-TOOLS-CUSTOM-FIELD-002** — `mantiene`. No semantic change. Its `### Implementa` pointers cite `@app/iam/tag/.../submit-custom-field-values/*` by `file:line`; the mechanical token/type swap in `iam-submit-custom-field-values-tag.handler.ts` may shift those line numbers — declare a post-archive `Implementa` line-pointer refresh, no rule-body change.
- **BR-TOOLS-CUSTOM-FIELD-003** — `mantiene`. Permission-inheritance invariant is in `@api/iam/tag` controllers, untouched.
- **BR-TOOLS-CUSTOM-FIELD-004** — `mantiene`. Its fail-closed (`contains`, no `IS NULL OR`) invariant is preserved verbatim in the adapter. `### Implementa` cites the adapter file (`@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts`) — path stays stable (adapter file does not move), but line numbers may shift when the `implements` clause and DTO type rename; declare a post-archive `Implementa` line-pointer refresh, no rule-body change.

No new rules. No derogations.

## Harness rules applicable

- **HR-BRIDGES-001** (`blocking`, `@bridges/**`) — **COMPLY**. Every artifact (new supplier-territory port + token, re-targeted adapter, new bridge provider, removed consumer slice) stays under `@bridges/`; no `@app→@app` import is introduced. The change ADDS a platform-capability variant to case-1 *guidance* in the rule file — an additive clarification, not a derogation: the enunciado, the `@app→@app` lintable core, and the results of the existing cases are all unchanged.
- **HR-BARRELS-002** (`blocking`, `@bridges/**`) — **COMPLY**. The new port/token surface is exposed through the module barrel and the adapter through its `adapters/` sub-barrel; consumers import from barrels (`@bridges/tools/custom-field`), never deep paths.
- **HR-BARRELS-001** (`informational`, `@bridges/**`, `@app/**`) — **COMPLY**. Migrated handlers import the token/interface via the `@bridges/tools/custom-field` barrel.
- **HR-ACL-001** (`blocking`, `@bridges/**`, `@app/**`) — **COMPLY**. The DTO reuses the canonical `ToolsCustomFieldDefinitionTypeEnum` from `@api/graphql`; no `as unknown as` double cast is introduced.
- **HR-MODES-001** (`informational`, `@app/**`) — **COMPLY**. The reusability generalization is intentional framework-mode work materialized in `@bridges/` (the open-host port); the `@app/iam/tag` edits are a mechanical token/type rename with no speculative defensive code added to the affected handlers.
- **HR-CODEGEN-001** (`blocking`, `@app/**`, `@api/**`) — **COMPLY**. The touched `@app/iam/tag` custom-field handlers are hand-written (no `@aurora-catalyst-generated` header); they are edited directly, no generated-file reconciliation is involved.

## Impact

- **Backend `@bridges/`**: new `tools/custom-field/ports/` (port + token + barrel); adapter `implements` clause + imports change; new `providers/tools-custom-field-definition-reader.bridge.ts`; removed `iam/custom-field/` slice + `providers/iam-custom-field-definition-reader.bridge.ts`; `bridges.module.ts` provider + export swap; `providers/index.ts` barrel swap.
- **Backend `@app/iam/tag/`**: `get-custom-field-values` and `submit-custom-field-values` handlers (+ their specs) swap the injected token and interface type; `route-custom-field-value-to-column.ts` type import may follow.
- **Tests**: adapter spec + two handler specs update mock token/type (mechanical); custom-field suite (19 suites / 130 tests) must remain green.
- **Docs / governance**: `openspec/specs/cross-bc-ports/spec.md` (via delta), `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`, `cliter/harness-rules/bridges.md` (case-1 clarification; `pnpm hr:generate` to regenerate the index).
- **Business-rules catalog**: post-archive `Implementa` line-pointer refresh for BR-TOOLS-CUSTOM-FIELD-002 and -004 (no rule-body change).
- **No API, GraphQL, DB, or runtime-behavior impact.** No consumer outside the two `iam/tag` handlers references the old token.
