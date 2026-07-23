> **Test posture (design D6).** This change relocates a contract and mechanically
> renames a token/type — it writes NO new hand-written business logic, so the
> red→green→refactor cycle does not apply (there is no new behavior to drive a
> failing test). The obligation is REGRESSION: the existing adapter spec and the
> two handler specs are updated mechanically (mock token/type rename, assertions
> unchanged) and the full custom-field suite (19 suites / 130 tests) MUST stay
> green after each group. Runner: `pnpm --filter aurora-back test` — scope it to
> the touched specs (e.g. `-- custom-field` or the individual spec paths).

## 1. New supplier-territory port surface

- [ ] 1.1 Create `backend/src/@bridges/tools/custom-field/ports/tools-custom-field-definition-reader.port.ts` — `interface IToolsCustomFieldDefinitionReader` with the same three methods (`resolveDefinition(definitionId, entityType)`, `listRequiredDefinitions(entityType)`, `listActiveOptionIds(definitionId)`) and DTO `ToolsCustomFieldDefinitionSnapshot` (fields `id`, `key`, `type`, `scale`, `required`, `searchable`, `filterable`, `labelI18n`; `type` typed via canonical `ToolsCustomFieldDefinitionTypeEnum` from `@api/graphql` — HR-ACL-001 COMPLY, no double cast). Port carries a supplier-anchored JSDoc explaining the open-host platform-capability variant.
- [ ] 1.2 Create `backend/src/@bridges/tools/custom-field/ports/tools-custom-field-definition-reader.token.ts` — `export const TOOLS_CUSTOM_FIELD_DEFINITION_READER = Symbol('TOOLS_CUSTOM_FIELD_DEFINITION_READER');`
- [ ] 1.3 Create `backend/src/@bridges/tools/custom-field/ports/index.ts` (barrel: port + token) and `backend/src/@bridges/tools/custom-field/index.ts` (module barrel re-exporting `./ports` and `./adapters` per HR-BARRELS-002: contracts on the module barrel, adapters via the sub-barrel).

## 2. Re-target the adapter

- [ ] 2.1 Update `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts` — change `implements IIamCustomFieldDefinitionReader` → `implements IToolsCustomFieldDefinitionReader`, return types `IamCustomFieldDefinition` → `ToolsCustomFieldDefinitionSnapshot`, and the import to `@bridges/tools/custom-field`. Method bodies UNCHANGED — preserve every explicit `deletedAt` guard and the `{ entityTypes: { contains: entityType } }` check with NO `IS NULL OR` branch (fail-closed; keeps BR-TOOLS-CUSTOM-FIELD-004 intact). Refresh the JSDoc references (`design.md D1` of this change) alongside the existing `add-custom-fields` / `remodel-custom-field-group-association` citations.
- [ ] 2.2 Update `backend/src/@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.spec.ts` — mechanical rename of the mocked interface type / imports to `IToolsCustomFieldDefinitionReader` + `ToolsCustomFieldDefinitionSnapshot`; assertions unchanged (including the array-contains / no-`IS NULL OR` assertion that guards BR-TOOLS-CUSTOM-FIELD-004). Run the adapter spec — must be green.

## 3. Bridge provider + composition-root swap

- [ ] 3.1 Create `backend/src/@bridges/providers/tools-custom-field-definition-reader.bridge.ts` — `export const toolsCustomFieldDefinitionReaderBridge: Provider = { provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useExisting: ToolsCustomFieldDefinitionReaderAdapter };` (importing the token from `@bridges/tools/custom-field` and the adapter from its `adapters` sub-barrel).
- [ ] 3.2 Update `backend/src/@bridges/providers/index.ts` — swap the barrel export from `iam-custom-field-definition-reader.bridge` to `tools-custom-field-definition-reader.bridge`.
- [ ] 3.3 Update `backend/src/@bridges/bridges.module.ts` in lockstep — swap the imported token symbol (`IAM_CUSTOM_FIELD_DEFINITION_READER` → `TOOLS_CUSTOM_FIELD_DEFINITION_READER`, sourced from `@bridges/tools/custom-field`), the provider entry (`iamCustomFieldDefinitionReaderBridge` → `toolsCustomFieldDefinitionReaderBridge`) in `providers[]`, and the exported symbol in `exports[]`. `ToolsModule` stays imported (adapter registration unchanged, zero-leak).

## 4. Migrate the consumers (mechanical token/type swap)

- [ ] 4.1 Update `backend/src/@app/iam/tag/application/get-custom-field-values/iam-get-custom-field-values-tag.handler.ts` — inject `TOOLS_CUSTOM_FIELD_DEFINITION_READER`, type against `IToolsCustomFieldDefinitionReader`, import from `@bridges/tools/custom-field` (barrel — HR-BARRELS-001 COMPLY). No handler logic change.
- [ ] 4.2 Update `backend/src/@app/iam/tag/application/submit-custom-field-values/iam-submit-custom-field-values-tag.handler.ts` (and `route-custom-field-value-to-column.ts` if it imports the DTO type) — same mechanical token/type/import swap. No handler logic change (keeps BR-TOOLS-CUSTOM-FIELD-002 intact).
- [ ] 4.3 Update the two handler specs (`iam-get-custom-field-values-tag.handler.spec.ts`, `iam-submit-custom-field-values-tag.handler.spec.ts`) and `route-custom-field-value-to-column.spec.ts` — rename mock token/type only; assertions unchanged. Run these specs — must be green.

## 5. Remove the old consumer slice

- [ ] 5.1 Delete `backend/src/@bridges/iam/custom-field/` in full (`ports/iam-custom-field-definition-reader.port.ts`, `ports/iam-custom-field-definition-reader.token.ts`, `ports/index.ts`, `index.ts`) and `backend/src/@bridges/providers/iam-custom-field-definition-reader.bridge.ts`.
- [ ] 5.2 Grep gate: `rg 'IAM_CUSTOM_FIELD_DEFINITION_READER|IIamCustomFieldDefinitionReader|IamCustomFieldDefinition\b' backend/src` MUST return zero hits. Fix any straggler before proceeding.

## 6. Governance docs

- [ ] 6.1 Update `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` — extend the read-vs-write decision tree with the third variant (platform-capability supplier-territory READ port), citing the precedents `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` and `TOOLS_KEY_VALUE_CONFIG`, and `TOOLS_CUSTOM_FIELD_DEFINITION_READER` as the worked example. Then invoke the `catalyst-update-skill-registry` skill (SKILL.md content changed).
- [ ] 6.2 Nuance case 1 of `cliter/harness-rules/bridges.md` (HR-BRIDGES-001) as an ADDITIVE clarification — add the platform-capability read-port variant to case-1 guidance WITHOUT changing the enunciado or any existing `Casos exhaustivos` result (design D5). This is COMPLY, NOT a derogation: do NOT change `state`, do NOT mint a new HR id. If `pnpm hr:validate` or the content-guard flags the edit as a semantic matrix change, STOP and escalate rather than forcing it.
- [ ] 6.3 Run `pnpm hr:generate && pnpm hr:validate` — index regenerates and validation passes (exit 0).

## 7. Verification

- [ ] 7.1 Run the full custom-field suite (`pnpm --filter aurora-back test -- custom-field`) — all 19 suites / 130 tests green; boot the app (or a DI-compilation check) to confirm `TOOLS_CUSTOM_FIELD_DEFINITION_READER` resolves and no leftover symbol import breaks NestJS DI.
- [ ] 7.2 Verification gate (FRESH context, NOT the implementer): run `/code-review` over the change's diff and fix confirmed findings. Medium tier — mechanical contract relocation within the established architecture, no new logic. Security-review gate is NOT scheduled: although files under `iam/tag` are touched, the edits are a cross-BC DI-token rename with NO change to `@Auth`/permissions/guards, secrets, endpoints, uploads, raw queries, or token/session handling (surface-based gate, surface untouched).

## 8. Post-archive catalog maintenance

- [ ] 8.1 After `/opsx:archive`, refresh the `### Implementa` line-pointers in `cliter/tools/business-rules/custom-field.md` for BR-TOOLS-CUSTOM-FIELD-002 (into `submit-custom-field-values` handler) and BR-TOOLS-CUSTOM-FIELD-004 (into the adapter file) if the token/type rename shifted their cited line numbers. Rule BODIES are unchanged (all declared `mantiene`) — this is a pointer refresh only, NOT a `/business-rules:promote` (no `deroga`/`extiende`/`Nuevas` was declared). Run `pnpm br:generate` if any pointer changes.
