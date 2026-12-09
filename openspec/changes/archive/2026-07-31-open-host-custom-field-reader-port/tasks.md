> **Test posture (design D7).** This change relocates a contract and mechanically
> renames a token/type — it writes NO new hand-written business logic, so the
> red→green→refactor cycle does not apply (there is no new behavior to drive a
> failing test). The obligation is REGRESSION: the adapter spec is updated
> mechanically (mock token/type rename, assertions unchanged) and the backend
> suite MUST stay green after each group. Runner: `npx jest custom-field` from
> `backend/` (~35 s, runs the full suite). Because no consumer injects the token,
> the suite does NOT cover the DI wiring — the boot / DI-compilation check in
> group 6 is the only thing that does.

> **Scope note.** The `iam/tag` consumer migration that this change originally
> carried is GONE: the pilot was reverted (`2293e06d` / `a195a0be`) and both
> handlers no longer exist. The port ships with zero consumers, deliberately
> (design D4).

## 1. New supplier-territory port surface

- [x] 1.1 Create `backend/src/@bridges/tools/custom-field/ports/tools-custom-field-definition-reader.port.ts` — `interface IToolsCustomFieldDefinitionReader` with the same three methods (`resolveDefinition(definitionId, entityType)`, `listRequiredDefinitions(entityType)`, `listActiveOptionIds(definitionId)`) and DTO `ToolsCustomFieldDefinitionSnapshot` (fields `id`, `key`, `type`, `scale`, `required`, `searchable`, `filterable`, `labelI18n`; `type` typed via the canonical `ToolsCustomFieldDefinitionTypeEnum` from `@api/graphql` — HR-ACL-001 COMPLY, no double cast).
- [x] 1.2 Write the port's JSDoc to STAND ALONE (proposal: "Port JSDoc rewritten"). Document, per method, what it guarantees and what it rejects (`NotFoundException` on missing / soft-deleted / not-associated; array-contains on `entityTypes`, fail-closed). Do NOT carry over the current port's consumer-side framing or its pointers into the archived change (`task 5.14/5.15`, `FIX F3`, `design.md D1`) — those cite artifacts a future reader will not open. A supplier-anchored note explaining the open-host platform-capability variant belongs here.
- [x] 1.3 Create `backend/src/@bridges/tools/custom-field/ports/tools-custom-field-definition-reader.token.ts` — `export const TOOLS_CUSTOM_FIELD_DEFINITION_READER = Symbol('TOOLS_CUSTOM_FIELD_DEFINITION_READER');`
- [x] 1.4 Create `backend/src/@bridges/tools/custom-field/ports/index.ts` (barrel: port + token) and `backend/src/@bridges/tools/custom-field/index.ts` (module barrel re-exporting `./ports` and `./adapters`, per HR-BARRELS-002: contracts on the module barrel, adapters via the sub-barrel).

## 2. Re-target the adapter

- [x] 2.1 Update `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts` — change `implements IIamCustomFieldDefinitionReader` → `implements IToolsCustomFieldDefinitionReader`, return types `IamCustomFieldDefinition` → `ToolsCustomFieldDefinitionSnapshot`, and the import to the `@bridges/tools/custom-field` barrel. Method bodies UNCHANGED — preserve every explicit `deletedAt` guard and the `{ entityTypes: { contains: entityType } }` check with NO `IS NULL OR` branch (fail-closed; keeps BR-TOOLS-CUSTOM-FIELD-004 intact). Also fix the file's header comment, which currently describes the adapter as implementing "the `IIamCustomFieldDefinitionReader` port".
- [x] 2.2 Update `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.spec.ts` — mechanical rename of the mocked interface type / imports to `IToolsCustomFieldDefinitionReader` + `ToolsCustomFieldDefinitionSnapshot`; assertions unchanged, including the array-contains / no-`IS NULL OR` assertion that guards BR-TOOLS-CUSTOM-FIELD-004. Note the spec has a contract test named `'adapter implements IIamCustomFieldDefinitionReader contract (resolveDefinition present)'` — rename the test title too, or it will describe an interface that no longer exists. Run the adapter spec — must be green.

## 3. Bridge provider + composition-root swap

- [x] 3.1 Create `backend/src/@bridges/providers/tools-custom-field-definition-reader.bridge.ts` — `export const toolsCustomFieldDefinitionReaderBridge: Provider = { provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useExisting: ToolsCustomFieldDefinitionReaderAdapter };` (token from `@bridges/tools/custom-field`, adapter from its `adapters` sub-barrel).
- [x] 3.2 Update `backend/src/@bridges/providers/index.ts` — swap the barrel export from `iam-custom-field-definition-reader.bridge` to `tools-custom-field-definition-reader.bridge`.
- [x] 3.3 Update `backend/src/@bridges/bridges.module.ts` in lockstep — swap the imported token symbol (`IAM_CUSTOM_FIELD_DEFINITION_READER` → `TOOLS_CUSTOM_FIELD_DEFINITION_READER`, sourced from `@bridges/tools/custom-field`), the provider entry (`iamCustomFieldDefinitionReaderBridge` → `toolsCustomFieldDefinitionReaderBridge`) in `providers[]`, and the exported symbol in `exports[]`. `ToolsModule` stays imported (adapter registration unchanged, zero-leak).
- [x] 3.4 Check `backend/src/@api/tools/tools.module.ts` — it carries a comment stating the adapter "implements iam's `IIamCustomFieldDefinitionReader`". Update it; a stale comment here is how the next reader re-learns the wrong ownership.

## 4. Remove the old consumer slice

- [x] 4.1 Delete `backend/src/@bridges/iam/custom-field/` in full (`ports/iam-custom-field-definition-reader.port.ts`, `ports/iam-custom-field-definition-reader.token.ts`, `ports/index.ts`, `index.ts`) and `backend/src/@bridges/providers/iam-custom-field-definition-reader.bridge.ts`. If `@bridges/iam/` is left with no other slice, remove the now-empty directory too.
- [x] 4.2 Grep gate: `rg 'IAM_CUSTOM_FIELD_DEFINITION_READER|IIamCustomFieldDefinitionReader|IamCustomFieldDefinition\b' backend/src` MUST return zero hits. Fix any straggler before proceeding.

## 5. Governance docs

- [x] 5.1 Update `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` — extend the read-vs-write decision tree with the third variant (platform-capability supplier-territory READ port), citing the precedents `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` and `TOOLS_KEY_VALUE_CONFIG`, and `TOOLS_CUSTOM_FIELD_DEFINITION_READER` as the worked example. Then invoke the `catalyst-update-skill-registry` skill (SKILL.md content changed).
- [x] 5.2 Nuance case 1 of `blueprint/harness-rules/bridges.md` (HR-BRIDGES-001) as an ADDITIVE clarification — add the platform-capability read-port variant to case-1 guidance WITHOUT changing the enunciado or any existing `Casos exhaustivos` result (design D6). This is COMPLY, NOT a derogation: do NOT change `state`, do NOT mint a new HR id. If `pnpm hr:validate` or the content-guard flags the edit as a semantic matrix change, STOP and escalate rather than forcing it.
- [x] 5.3 Run `pnpm hr:generate && pnpm hr:validate` — index regenerates and validation passes (exit 0).
- [x] 5.4 If any CLI-mirrored file changed (`blueprint/**`, `docs/**`), run `node scripts/packager/publish.mjs` and commit the result. The pre-commit hook regenerates catalog indexes but does NOT sync the scaffold mirror, and CI's "Check mirror <-> source drift" step fails otherwise (hit on PR #61).

## 6. Verification

- [x] 6.1 Run the backend suite (`npx jest` from `backend/`) — must be fully green, zero failures. Redirect to a file and echo `$?`: a piped run (`| tail`) reports the pipe's exit code, not jest's. **Done: 314 suites / 2456 tests passed, jest exit 0; `tsc -p tsconfig.json --noEmit` exit 0; grep gate zero hits.**
- [x] 6.2 Boot the app (or run a DI-compilation check) to confirm `TOOLS_CUSTOM_FIELD_DEFINITION_READER` resolves and no leftover symbol import breaks NestJS DI. This is NOT optional and NOT covered by 6.1: with zero consumers injecting the token, no test exercises the `useExisting` mapping (design D4/D7).

  **Done — the app boots, confirmed by the developer running it.** A partial token swap fails loudly at boot, so a clean start is the evidence this task asked for.

  Also verified statically beforehand: the provider maps `provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER` / `useExisting: ToolsCustomFieldDefinitionReaderAdapter`; `bridges.module.ts` imports `ToolsModule`, registers the bridge in `providers[]` and exports the token; `tools.module.ts` both provides and exports the adapter; every reference resolves through the same barrel export with `tsc` clean, so the `Symbol` identity holds.

  **Do NOT try to replace this with a jest DI-compilation check — it was attempted and it cannot work here.** `Test.createTestingModule({ imports: [BridgesModule] }).compile()` pulls the auth strategy into the graph, which imports `jwks-rsa` → `jose@6` (pure ESM). ts-jest does not transform it and the suite dies with `SyntaxError: Unexpected token 'export'` before any assertion runs. Booting the app is the only route to this evidence in this project.
- [x] 6.3 Verification gate (FRESH context, NOT the implementer): run `/code-review` over the change's diff and fix confirmed findings. Medium tier — mechanical contract relocation within the established architecture, no new logic. Security-review gate is NOT scheduled: the surface (auth/permissions/guards, secrets, endpoints, uploads, raw queries, token/session handling) is untouched. **Done: two independent fresh-context reviewers (architecture/convention and correctness/completeness). Zero findings from either — nothing to fix.**

## 7. Post-archive catalog maintenance

- [x] 7.1 After `/opsx:archive`, refresh the `### Implementa` line-pointers in `blueprint/tools/business-rules/custom-field.md` for BR-TOOLS-CUSTOM-FIELD-004 if the `implements`/DTO rename shifted the adapter's cited line numbers. The rule BODY is unchanged (declared `mantiene`) — this is a pointer refresh only, NOT a `/business-rules:promote` (no `deroga`/`extiende`/`Nuevas` was declared). Run `pnpm br:generate` if any pointer changes, then task 5.4's mirror sync.

  **Done.** The rename shifted all four cited lines by one (the adapter's header comment grew): `resolveDefinition` `82 → 83` with its `deletedAt` guard `89 → 90`, `listRequiredDefinitions` `125 → 126` with its `deletedAt` filter `128 → 129`. The spec pointer (`adapter.spec.ts:143`) was unaffected. Rule body untouched, as declared. Delta spec merged into `openspec/specs/cross-bc-ports/spec.md` as a new requirement placed after the two placement requirements it qualifies (canonical port structure and co-located token), so a reader meets the sanctioned variant right after the rule it varies.
