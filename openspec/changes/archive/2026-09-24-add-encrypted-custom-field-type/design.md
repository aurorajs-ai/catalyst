## Context

See `proposal.md` for the motivation (T-179). This section records only the current state that shapes the approach.

- **The value table has a fixed column set.** `getCustomFieldValueProperties` (`packages/cli/src/generator/domain/custom-field-value.ts:177-199`) is the one list the Drizzle schema, the GraphQL SDL type, the satellite FieldSchema and the upsert's writable columns are derived from. The value service template hardcodes a matching columns interface and an empty-columns constant (`…-custom-field-value.service.ts.eta:64-81`) and routes each type in `routeValue` (`:204-297`).
- **The `encrypted` property type exists** (T-177, change `add-encrypted-property-type`, merged but not archived). Its handler (`packages/core-back/src/modules/type-handlers/handlers/encrypted.type-handler.ts`) encrypts in `sanitize` with `Crypt.encryptWithAuroraPublicKey` and returns `undefined` in `format`. `encrypted` maps to a `text` Drizzle column and `GraphQLString`. `MASKED_PROPERTY_TYPES` (`masked-properties/masked-property-registry.ts:15`) lists `secret`, `password` and `encrypted`.
- **Masking is per FieldSchema column.** The query guard checks each scalar it resolves (`masked-property-query.guard.ts:116-125`, `assertPropertyNotMasked`), and a `where` relation key recurses into the relation's target schema, so a predicate nested under `customFieldValues` is checked against the satellite FieldSchema. Both satellite schemas are registered (`backend/src/@config/drizzle/aurora-field-schemas.ts:178-179`).
- **The satellite write bypasses the FieldSchema.** The parent handler's `@ApplySchema` sanitizes the submitted `customFieldValues` items (`{ definitionId, value }`) against the satellite schema (`sanitize-record.function.ts`, relation branch). Those items carry no `valueEncrypted` key, so nothing is encrypted there. The row that reaches the database is built by `routeValue` and written by `applyWritePlan` → `repository.upsert` → `DrizzleRepositoryBase.executeUpsert` (`drizzle-base.repository.ts:738-775`), which runs no type handler.
- **The required check reads raw rows.** `buildWritePlan` reads persisted rows through `repository.findByParentId` (`executeFindMany`, no `@Format`), so a masked column does not hide a row from BR-TOOLS-CUSTOM-FIELD-006.
- **Frontend exhaustive sites.** `CustomFieldValueType` (`frontend/src/@aurora/components/data-table/types.ts:45`) is exhaustively switched or keyed in `pickCustomFieldValue` (`data-table/lib/custom-field-column.ts:57-76`), `VALUE_COLUMN_BY_TYPE` (`data-table/lib/resolve-custom-field-filter.ts:28-35`), `FIELD_COL_SPAN_CLASS` and the template `@switch` (`custom-field-capture-form/custom-field-capture-form.component.ts:24-31,121-165`), `emptyValueFor` (`custom-field-capture-form/lib/build-custom-field-capture-model.ts:10-23`), and the `tools` adapter's `VALUE_TYPE_BY_ENUM` (`frontend/src/app/domains/admin/apps/tools/custom-field-definition/data-access/custom-field-catalog.tools-query.ts:50-57`).

### Measured facts

**M1 — unformatted read operations over the value table.** The value table exposes no operation of its own: its repository has only `findByParentId`, `upsert` and `deleteByDefinitionId` (`backend/src/@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent-custom-field-value.repository.ts:38-80`), and `getCustomFieldValueExcludedFiles` lists no `get-raw` file for it (`custom-field-value.ts:151-164`). The generator's refusal `validateMaskedPropertyGetRawExclusion` (`packages/cli/src/generator/handlers/back.handler.ts:81-93`) scans only `schema.aggregateProperties` (and pivot schemas, `:263`); it does not scan the satellite property list, and it does not need to, because no `getRaw` is generated for the satellite. The parent's own `getRaw` is excluded in both fixture modules (`blueprint/fixture/custom-field-parent.aurora.yaml:95-96`, `blueprint/fixture/custom-field-child.aurora.yaml:95-96`), and `DrizzleRepositoryBase` has no `getRaw` implementation at all (zero matches in `drizzle-base.repository.ts`). Result: no unformatted read of `valueEncrypted` reaches the API. No decision above is contradicted and no generator change is needed for M1.

**M2 — the generated fragment.** The `customFieldValues` block of the `<Aggregate>Fields` fragment is a hardcoded list in `packages/cli/src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta:170-186`: `id`, `definitionId`, `valueText`, `valueNumber`, `valueDate`, `valueBoolean`, `valueOptionId`, `valueOptionIds`. It is NOT built from `getCustomFieldValueProperties`, and it is not passed through `isMaskedReadProperty`. Adding `valueEncrypted` to the property list therefore leaves the fragment unchanged: the value is not selected, and `id`/`definitionId` stay selected, which is what D6 needs. No decision above is contradicted.

## Goals / Non-Goals

**Goals:**

- One ENCRYPTED type end to end with no new category of artifact: a column in the existing value table, a case in the existing routing, a case in the existing capture component.
- Encryption happens at exactly one point, and that point is testable in a generated-code template test and in the fixture e2e.

**Non-Goals:**

- A decrypting read API, port or service for custom-field values. The first consumer (ACME SFTP configuration, T-168) decides its own read path; this change proves the repository path works.
- Clearing a stored ENCRYPTED value from the capture form.
- Changing `searchable`/`filterable` validation on the `tools` admin side. The flags are ignored for ENCRYPTED, as `searchable` already is for NUMBER, DATE and BOOLEAN.
- Extending the `getRaw` refusal to satellite columns (see M1).

## Decisions

### D1 — A dedicated `valueEncrypted` column typed `encrypted`

Add `{ name: 'valueEncrypted', nullable: true, type: 'encrypted' }` to `getCustomFieldValueProperties`, after `valueOptionIds`. Every consumer of that list picks it up: the Drizzle column (`text('value_encrypted')`), the SDL field (nullable `GraphQLString`), the satellite FieldSchema entry (`type: 'encrypted'`), and the upsert's `conflictUpdateFields` (`getCustomFieldValueWritableColumnNames`). `buildCustomFieldValueIndexProperties` is not touched, so the column carries no index, like `valueText`.

Alternative rejected: reuse `valueText` and encrypt into it. Masking and the query guard work per FieldSchema column, so typing `valueText` as `encrypted` would mask every TEXT value and reject every TEXT filter. A per-row type switch would need a new masking mechanism in core-back, which is architectural.

### D2 — Encryption is explicit, in `routeValue`, once

`ENCRYPTED` is added to the `type` enum of `blueprint/tools/custom-field-definition.aurora.yaml`, and its `description` names the new column. The value service template gets a `case ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED` in `routeValue`:

- a value that is not a string → 400 `tools.error.customFieldValueInvalidType` naming the key (same shape as the other types);
- a string → `{ ...EMPTY_COLUMNS, valueEncrypted: Crypt.encryptWithAuroraPublicKey(value) }`, with `Crypt` imported from `@aurorajs.dev/core-back`.

The columns interface and the empty-columns constant gain `valueEncrypted: string | null` / `valueEncrypted: null`.

Why explicit and not through the FieldSchema `sanitize`: the satellite row is never passed through `sanitizeRecord` (see Context). The parent's `@ApplySchema` only sees `{ definitionId, value }` items, and `executeUpsert` runs no handler. So `routeValue` is the only place that turns the plaintext into a column value.

Proof that the value is neither stored in clear nor encrypted twice:

- in clear: the only producer of `valueEncrypted` is the ENCRYPTED case, which returns ciphertext; every other case spreads the empty constant, where `valueEncrypted` is `null`. A TEXT case never writes it.
- twice: `applyWritePlan` passes `upsert` rows straight to the repository, and no FieldSchema pass runs after `routeValue`. The client cannot resend a ciphertext to be re-encrypted, because no read returns it (D4). The e2e decrypts the stored value and asserts it equals the plaintext, which fails if a second encryption ran.

The value's encoding is not changed (no trim, no length check). Empty-string handling stays as today: the frontend sends a blank as `null` (which deletes), and an API client that sends `''` stores the ciphertext of `''`, like TEXT stores `''`.

The Swagger description of `<Bc><Module>CustomFieldValueInputDto.value` lists ENCRYPTED with the other types.

### D3 — Server-side recovery through the repository

Server-side code recovers the plaintext with `repository.findByParentId(parentId)` (no `@Format`, returns the ciphertext column) and `Crypt.decryptWithAuroraPrivateKey(row.valueEncrypted)`, the same call `ToolsKeyValueConfigService` makes for a SECRET (`backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.ts:157-159`): one explicit call at the point of use, no plaintext cached. This change adds no decrypting method. The AC#4 test in the fixture e2e is the executable example: write a value through the API, read the row through `FixtureDrizzleCustomFieldParentCustomFieldValueRepository`, assert the column differs from the plaintext, decrypt it back.

### D4 — No read returns the value; no query references it

- Formatted reads: the satellite FieldSchema entry `type: 'encrypted'` makes `@Format` drop `valueEncrypted` from every row of `customFieldValues`, which the parent's relation entry recurses into. A GraphQL document that selects `valueEncrypted` explicitly receives `null`, because the SDL field is nullable.
- Query guard: nothing to build. `valueEncrypted` is a masked scalar of a registered schema, so `where` (nested under `customFieldValues`), `order` and `aggregation` dot-paths are rejected with `MaskedPropertyQueryError`.
- Fragment: unchanged (M2).
- Frontend list: `mergeCustomFieldColumns` creates NO column for an ENCRYPTED definition. Its cell could never show a value (the API never returns it), so a column would always be empty; the owner rejected that. With no column there is nothing to search, filter or sort: `encrypted` is not in `GENERAL_SEARCH_ELIGIBLE_TYPES`, and the generated list's `customFieldSearchColumns` only takes `text`/`select`/`multiselect`.
- `VALUE_COLUMN_BY_TYPE` gets no `encrypted` entry and `CustomFieldValueColumn` gets no `valueEncrypted` member: the filter vocabulary cannot name the column. The map is keyed by `Exclude<CustomFieldValueType, 'encrypted'>`, so the compiler rejects an `encrypted` filter target; no runtime branch is added for it.

### D5 — Write-only capture

- `CustomFieldValueType` gains `'encrypted'`. `pickCustomFieldValue` returns `undefined` for it (the row type has no value field for it). `emptyValueFor('encrypted')` returns `''`. `FIELD_COL_SPAN_CLASS.encrypted` is `'col-span-12 md:col-span-6'`. The `tools` adapter maps `ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED` to `'encrypted'`.
- The template gets `@case ('encrypted')` with `<aurora-password-input [inputId]="definition.definitionId" [formField]="textFieldOf(definition.definitionId)" [showGenerate]="false" [showPasswordLabel]="'ShowPassword' | transloco" [hidePasswordLabel]="'HidePassword' | transloco" />`. It reuses the existing string reader, so no new cast is written (HR-ACL-001). `AuroraPasswordInput` is imported by leaf path (`../password-input`), as the component already does for its other controls, to keep the barrel graph acyclic (HR-BARRELS-004). The two root i18n keys already exist in `frontend/public/i18n/{en,es}.json`.
- `buildCustomFieldSubmission` is NOT changed. The seed of an ENCRYPTED definition is `''`, so an untouched input equals its seed and is not sent. A required ENCRYPTED left empty is "missing", so rule (b) does not send it either. No `null` is sent, so no row is deleted.
- Accepted consequence (owner, YAGNI): the form cannot clear a stored ENCRYPTED value.

### D6 — Client-side required reads the persisted rows

`customFieldCaptureEntrySchema` takes a second, required argument: `persistedDefinitionIds: Signal<ReadonlySet<string>>`. Its required rule becomes:

```ts
const definition = definitionsById().get(ctx.key());
const keptByPersistedRow =
  definition?.type === 'encrypted' && persistedDefinitionIds().has(ctx.key());
if (definition?.required && !keptByPersistedRow && isCustomFieldValueMissing(ctx.value())) {
  return { kind: 'required' };
}
```

The generated form and form-embed templates add one computed next to `customFieldValuesInitial`:

```ts
private readonly customFieldPersistedDefinitionIds = computed(
  () => new Set(this.customFieldValuesInitial().map((value) => value.definitionId)),
);
```

and pass it to `customFieldCaptureEntrySchema(this.customFieldDefinitionsById, this.customFieldPersistedDefinitionIds)`. The persisted rows still arrive for ENCRYPTED: the fragment selects `id` and `definitionId`, and only the value column is masked. In create mode `initial()` has no rows, so the set is empty and the rule is the ordinary one. The argument is required rather than optional so that any host that does not pass it fails to compile, instead of silently losing the rule.

This keeps T-184's shape: one `applyEach` schema over the record, `buildCustomFieldSubmission`, `mergeCustomFieldCaptureModel` and the host `linkedSignal` are unchanged. The signal is read inside the validator, so a late catalog or a re-seeded `initial` re-evaluates the rule without rebuilding the form.

Alternative rejected by the owner: drop the client-side required rule for ENCRYPTED. The backend would still reject a create without the value, but the user would only learn it after pressing Save.

### D7 — Backend required enforcement is unaffected

`buildWritePlan` builds the resulting state from `findByParentId`, which returns the ENCRYPTED row (no `@Format`). An update that omits the value keeps the row in the resulting set (BR-TOOLS-CUSTOM-FIELD-006, case 4). No backend code changes for required.

### D8 — Test strategy and runners (TDD, red before green)

- Generator (`packages/cli`, not a workspace member): `pnpm --dir packages/cli install` once, then `pnpm cli:test`. RED tests extend the existing files: `test/generator/domain/custom-field-value-*.test.ts` (property list, writable columns, index parity unchanged), `test/codegen/backend/custom-field-value-schema-template.test.ts` (`text('value_encrypted')`), `custom-field-value-write-path-sdl.test.ts` (nullable `valueEncrypted`), `custom-field-value-service-template.test.ts` (the ENCRYPTED case calls `Crypt.encryptWithAuroraPublicKey` once and no other case writes `valueEncrypted`; the render type-checks), `test/codegen/frontend/custom-field-value-graphql-and-resolver.test.ts` (fragment selects `id`/`definitionId`, not `valueEncrypted`) and `custom-field-value-form.test.ts` (both form variants pass the persisted-ids signal).
- Frontend `@aurora` libs and component: `pnpm --filter aurora-front test --include '<spec glob>'` over `custom-field-capture-form/**/*.spec.ts` and `data-table/lib/*custom-field*.spec.ts`.
- Backend acceptance: `pnpm --filter aurora-back test:e2e -- test/acceptance/fixture/custom-field-capability.e2e-spec.ts`. It needs the linked `backend/.keys` for `Crypt`.
- Generated files (`@aurora-catalyst-generated`) are tested at the template level, never over the regenerated output.

### Harness rules

HR-CODEGEN-001 (regen with `--force`, per-file `.origin` reconciliation, relevance first), HR-PORTS-001 (the `@aurora` libs gain the type through their own local types), HR-BRIDGES-002 (the satellite field-schema gains a scalar, no relation), HR-ACL-001 (no new double cast) and HR-BARRELS-004 (leaf import of the password input) are honored as described in D1, D4 and D5.

## Risks / Trade-offs

- [The fixture regen rewrites BC-scope files (`fixture.seed.ts`, navigation, icons) with no `.origin`] → revert them unless the diff belongs to this change, per the `catalyst-cli` skill; the regen-review hook reports them.
- [Worktrees share the dev database and migrate on boot] → the new migration reaches the shared dev DB as soon as this worktree boots the backend; the migration only adds a nullable column, so `main` keeps working against it.
- [Rotating the RSA key pair makes every stored ENCRYPTED value unrecoverable] → inherited from the `encrypted` type (T-177) and documented there; no new mitigation.
- [An operator marks an ENCRYPTED definition `searchable`/`filterable`] → the flags are ignored in the list (D4); the admin form still shows them. Accepted, like `searchable` on NUMBER.
- ~~[Changing a definition's `type` from TEXT to ENCRYPTED leaves its old rows in `valueText`]~~ → closed: `type` is declared `createOnly: true` in `custom-field-definition.aurora.yaml`. An update carrying `type` is rejected at the generated update-by-id/update-many input, and the stored type never changes.

## Migration Plan

1. `pnpm db:generate --name add-custom-field-value-encrypted` after the fixture regen; review that `migration.sql` adds exactly `value_encrypted text` to `fixture_custom_field_parent_custom_field_value` and `fixture_custom_field_child_custom_field_value`, with no other statement.
2. Applied at boot by `DrizzleMigrationsRunner`, or by `pnpm db:migrate` where migrate-on-boot is off.
3. Rollback: drop the column; no existing row holds data in it before this change.

Every other `hasCustomFields` consumer gets the column on its next regen of that module, plus its own `db:generate`.
