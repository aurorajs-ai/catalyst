# Tasks — add-secret-property-type

**Tier COMPLEX, Framework mode. TDD IS ACTIVE in every repo** (red → green → refactor: write the failing test first, see it fail, then implement). Test runners: core-back `pnpm --filter <n/a> test` → **`pnpm test`** (jest, scoped `-t`/path during dev); CLI **`pnpm exec mocha`** scoped during dev, **`pnpm test`** FULL at the end (its `posttest` runs lint); consumer **`pnpm --filter aurora-back test`**. CLI-generated files carrying `@aurora-catalyst-generated` are exempt from TDD (test the `.eta` template / domain helper, not the artifact).

Order is load-bearing (D7): core-back handler → json-schema enum → CLI mapping+omission → consumer YAML+regen. Do NOT regen the consumer before the CLI `dist/` is rebuilt and core-back's handler exists.

## 1. `aurora-core-back` — SecretTypeHandler (its OWN openspec change)

> Authored in `/Users/carlos/Projects/aurora/aurora-core-back` under a new lightweight openspec change mirroring `2026-07-23-add-core-i18n-embedded-service`. Contract in `briefings/aurora-core-back.md`.

- [ ] 1.1 (RED) Write `src/modules/type-handlers/handlers/secret.type-handler.spec.ts` (jest) asserting: `validate` accepts a string, throws on non-string, passes null/undefined through when `nullable`, enforces `maxLength`; `format()` returns `undefined` for ANY input (string, null, undefined); `SecretTypeHandler.sanitize` is `undefined` (no transform). Run — see it fail.
- [ ] 1.2 (GREEN) Implement `src/modules/type-handlers/handlers/secret.type-handler.ts`: `validate` mirroring `varchar.type-handler.ts`; NO `sanitize`; `format(): unknown { return undefined; }` (D1).
- [ ] 1.3 Register in `src/modules/type-handlers/shared/type-handler.mapper.ts`: add the import and the `secret: SecretTypeHandler` entry (18th handler).
- [ ] 1.4 Update `src/modules/type-handlers/TYPE-HANDLERS.md` with the `secret` row (masked-on-read varchar; no sanitize).
- [ ] 1.5 Author the core-back openspec change artifacts (proposal/spec) declaring the `secret` handler under the appropriate capability (e.g. `schema-pipeline`); `pnpm test` green; `openspec validate --strict`.
- [ ] 1.6 NOTE (do not block): `npm publish` of `aurora-core-back` remains pending — same open item as the i18n-embedded-service change. `link:` makes the handler visible to the backend for local verification without publishing.

## 2. `aurora-json-schema` — enum

- [ ] 2.1 In `aurora-2.0.json`, add `"secret"` to the property `type` enum (currently L31–57, alphabetical: after `relationship`, before `smallint`). Keep alphabetical ordering consistent with the existing list.
- [ ] 2.2 Validate the JSON is well-formed and, if the repo has fixtures/tests, run them.

## 3. `aurora-catalyst-cli` — type registration

- [x] 3.1 `src/generator/domain/model.ts`: add `'secret'` to the `PropertyType` union (L11–35).
- [x] 3.2 `src/generator/domain/config.ts`: add `SECRET: 'secret' as const,` to `PROPERTY_TYPE` (L420–442).

## 4. `aurora-catalyst-cli` — type-keyed mappings (mirror `varchar`, D2)

> TDD: add/extend the config-mapping unit tests FIRST (find the existing type-mapping spec, e.g. the datetime-property-type tests, and add `secret` cases asserting each map returns the `varchar` value). Then edit the maps.

- [x] 4.1 `JAVASCRIPT_TYPES`: add `secret: 'string'`.
- [x] 4.2 `JAVASCRIPT_MODEL_TYPES`: add `secret: 'string'`.
- [x] 4.3 `SWAGGER_TYPES`: add `secret: 'String'`.
- [x] 4.4 `GRAPHQL_TYPES`: add `secret: 'GraphQLString'`.
- [x] 4.5 `DASHBOARD_COLUMN_TYPES`: add `secret: 'STRING'`.
- [x] 4.6 `UNACCENT_MAP`: add `secret: false`.
- [x] 4.7 `QUOTATION_TYPES`: add `secret: true`.
- [x] 4.8 `DTO_TYPES`: add `secret: () => 'string'`.
- [x] 4.9 `DRIZZLE_COLUMNS`: add a `secret` builder identical to `varchar`'s (`varchar('<col>', { length: maxLength ?? DEFAULT_TYPE_LENGTH.varchar })`) — reuse/delegate to the `varchar` builder.
- [x] 4.10 `DEFAULT_TYPE_LENGTH`: add `secret: 255` (mirror `varchar`).
- [x] 4.11 Grep-sweep the remaining type-keyed maps/switches for a `'varchar'` key and add the `secret` twin: `src/generator/utils/mocker.ts`, `src/generator/domain/property-validators.ts`, `src/generator/domain/property-width.ts`, `src/generator/domain/property-pick-model.ts`, `src/generator/domain/column-width.ts` (secret → same group as `varchar`). Confirm NO map is left without a `secret` entry (the "resolves all mappings" scenario). Also added `secret` to `property-mappers.ts::STRING_TYPES_REQUIRING_MIN_LENGTH` (field-schema `rules.minLength: 1` parity with `varchar` when `nullable: false` — not enumerated by name in design.md but same "mirror varchar" principle).

## 5. `aurora-catalyst-cli` — frontend read-surface omission (D3)

> TDD: for each surface, add a template/helper test with a fixture aggregate carrying a `secret` property asserting the field is ABSENT from the emitted output, BEFORE wiring the guard.

- [x] 5.1 Add a dedicated predicate `isSecretProperty(p) => p.type === 'secret'` (in `property-predicates.ts`, exposed via `it.predicates`). Do NOT bake the check into `isAllowProperty` (backend-bleed rationale, D3).
- [x] 5.2 Fragment: in `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta`, guard the per-property emission (L110 gate) with `!isSecretProperty(property)`. Apply the SAME guard inside the two nested-relation sub-selection loops (m2m block ~L99, nav block ~L154) so a related aggregate's `secret` is also omitted.
- [x] 5.3 Columns: in `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`, extend the `allowedProperties` chain (~L19–20) with `.filter(p => !it.predicates.isSecretProperty(p))`.
- [x] 5.4 Form fields: in `src/generator/domain/property-filters.ts`, exclude `secret` from `getFormDetailFieldsProperties` and `getFormGroupFieldsProperties` (both feed `*-form.component.ts.eta`, `*-form-embed.component.ts.eta`, `view-frame.eta`).
- [x] 5.5 Confirm the field-schema template emits `type: 'secret'` verbatim (D4). Verified: `makeScalarEntry` in `property-mappers.ts` passes `type: prop.type` through unchanged for non-i18n scalars, and the `.eta` template interpolates `entry.type` verbatim — no template change needed, confirmed via `buildFieldSchemaEntries` unit test.

## 5b. `aurora-catalyst-cli` — scope extension: `password` also masked from fragment/columns (D10, user-approved mid-implementation)

> TDD: extend the `secret-widget`/`secret-target` fixtures with a `password`-typed field each (`apiPassword` / `accessCode`); pin the asymmetry (password ABSENT from fragment own-selection + both nested relation blocks + columns, PRESENT in `getFormDetailFieldsProperties`/`getFormGroupFieldsProperties`) BEFORE wiring the guard.

- [x] 5b.1 Add `isMaskedReadProperty(p) => p.type === 'secret' || p.type === 'password'` (`property-predicates.ts`), kept separate from `isSecretProperty` (forms still need the narrower guard).
- [x] 5b.2 Fragment: replace the 3 `isSecretProperty` call sites installed in 5.2 (own-property gate, m2m nested loop, nav nested loop) with `isMaskedReadProperty`, so a `password` scalar is omitted the same way a `secret` one is — own property AND related-aggregate nested sub-selections.
- [x] 5b.3 Columns: replace the `isSecretProperty` filter installed in 5.3 with `isMaskedReadProperty`.
- [x] 5b.4 Form fields: NO CHANGE — `getFormDetailFieldsProperties`/`getFormGroupFieldsProperties` keep the `isSecretProperty` guard from 5.4, so `password` continues to be emitted into forms (the deliberate asymmetry).
- [x] 5b.5 Update spec artifacts: `specs/frontend-graphql-documents/spec.md` and `specs/frontend-module-generator/spec.md` requirements broadened to cover `password` (with the forms exception documented as its own scenario); `specs/secret-property-type/spec.md` gets a scope-note cross-reference (no requirement-text change, `secret`'s own guarantee is untouched); `design.md` gains D10 recording the user-approved extension and its rationale (dead-weight selection on a field guaranteed `undefined`, matching the fragment-trim precedent already catalogued in the `static-graphql-documents` archive memo).

## 6. `aurora-catalyst-cli` — verification

- [x] 6.1 Run scoped mocha specs for the touched areas green.
- [x] 6.2 Run the FULL `pnpm test` (includes `posttest` lint) green — do NOT skip; lint runs only in the full pass.
- [x] 6.3 `pnpm build` to refresh `dist/` (required before the consumer regen — dev entry loads from `dist/`). Run in the consumer session: `tsc -b && shx cp -r src/templates dist/`, exit 0. Verified the global `catalyst` binary resolves directly to this repo's `bin/run.js` (no separate install/link step needed) and `dist/generator/domain/config.js` carries the `secret` mappings before the consumer regen started.
- [x] 6.4 `pnpm exec openspec validate add-secret-property-type --strict` green.

## 7. `aurora-catalyst` — consumer phase 2 (briefings/aurora-catalyst.md)

- [x] 7.1 `blueprint/iam/user.aurora.yaml`: change `twoFactorAuthenticationSecret` (L76–81) and `rememberToken` (L82–91) from `type: varchar` to `type: secret`. Keep `maxLength`/`nullable`/`description` as-is.
- [x] 7.2 Regenerate: `catalyst generate back module --name=iam/user --force` (and the front module). Also regenerated the frontend of every OTHER module whose emitted fragment/columns changed under D10 (password now masked too): `o-auth/application`, `o-auth/client`, `hub/app`, `iam/account` (front only — their field-schema/Drizzle are untouched, only the frontend read-surface omission applies). `o-auth/application-client` (the m2m pivot) has no standalone `.aurora.yaml` and its frontend data-access is skipped by the CLI's own `generateModulePivotFiles` while `detailMode: dialog` (confirmed in `front.handler.ts`) — its leftover `secret` selection was orphaned dead code (no consumer imports it) and was hand-stripped instead.
- [x] 7.3 Verified `iam-user.field-schema.ts` shows `type: 'secret'` for both fields (regenerated cleanly, no `.origin`); diffed `iam-drizzle-user.schema.ts` against `HEAD` → NO change to the two columns (D8 holds). The regen DID propose an unrelated `.origin` on the drizzle file for `rowId` (`generatedByDefaultAsIdentity()`, the known pre-existing "identity row_id recurre en cada regen" drift) — rejected, out of scope.
- [x] 7.4 Retired the two fields from `frontend/.../iam/user/data-access/user.graphql.ts` — accepted the regen (fields + now-obsolete `// SECURITY` comment dropped, converging with D9/D10). Also converged `iam/account/data-access/account.graphql.ts`'s nested `user{}` SECURITY comment (same reasoning) via a manual surgical edit, NOT the `.origin` accept — see task report for why (the file's `.origin` mixed this good hunk with a `meAccountQuery`→`...IamAccountFields` regression and two additionalApis signature regressions, all rejected).
- [x] 7.5 (RED→GREEN) Added `backend/src/@app/iam/user/domain/iam-user.field-schema.spec.ts` mirroring `o-auth-application.field-schema.spec.ts`, mocking `@app/iam/account`. Verified RED against the pre-regen (`varchar`) field-schema via `git stash`, then GREEN after restoring. Also pins `password` stays `type: 'password'`.
- [ ] 7.6 (OPTIONAL) e2e in `backend/test/acceptance/iam/` — NOT done this session (explicitly optional; the field-schema pin spec + `graphql:types` + manual GraphQL introspection already give strong coverage). Left for a follow-up if desired.
- [x] 7.7 `pnpm --filter aurora-back build` green. `pnpm --filter aurora-back test` → 55/55 suites green for `iam|o-auth|hub`; full suite 311/314 suites green (2 pre-existing, unrelated failures in `@app/tools/custom-field-definition`, confirmed untouched by this change). Frontend `graphql:types` and `ng build` both green (only the pre-existing initial-bundle budget warning). Booted the backend against the live local Postgres — `Nest application successfully started` — and confirmed via GraphQL introspection against the ALREADY-RUNNING dev instance on :9080 that `IamUser`'s SDL still exposes `twoFactorAuthenticationSecret`/`rememberToken` (write side unchanged, D5) while an authenticated `iamGetUsers` value-level check was left as manual pending verification (requires a login/JWT flow beyond a cheap check).

## 8. Gates & close-out

- [x] 8.1 **Security gate** (`/security-review`, fresh context): the diff touches the security surface (secret masking, `iam/user` sensitive fields). Run it and fix confirmed findings BEFORE the verification gate.
- [x] 8.2 **Verification gate** (`judgment-day`, dual review, fresh context): judge diff AND test quality (would each new test FAIL if the logic broke?). Fix confirmed findings, re-judge to APPROVED. Result: APPROVED, 2 judges, 0 confirmed findings.
- [x] 8.3 Archive this change (`/opsx:archive`); write an archive-memo noting the consumer regen behavior (modules regenerated after this change omit `secret` fields from all read surfaces) and clearing static-graphql-documents follow-ups #2/#3.
- [ ] 8.4 `/business-rules:promote` in the consumer to crystallize `BR-IAM-USER-001` (creates `blueprint/iam/business-rules/user.md`).
