## Context

See proposal.md (Why) for the need. The shape of the solution follows from four facts already in the code.

- **Topology.** `packages/core-back` is a pnpm workspace member (`@aurorajs.dev/core-back`). The backend compiles against its `dist`, produced by the package's own build. Releases go through `pnpm release:core-back`. `packages/cli` is deliberately NOT a workspace member: it installs itself, is tested with `pnpm cli:test` and built with `pnpm cli:build`, and a regeneration runs its `dist`. `aurora-json-schema` is a separate repository with no npm identity; it reaches consumers through SchemaStore via `scripts/publish-to-schemastore.js`. The design notes of the archived precedents describe an older topology (a separate `aurora-core-back` repository linked with `link:`); it no longer applies.
- **Encryption primitive.** `Crypt.encrypt` (`packages/core-back/src/domain/shared/crypt.ts`) is hybrid: a random AES-256-GCM key and IV per call, the key wrapped with RSA-OAEP-SHA256. The output is `wrappedKey:iv:authTag:cipherText`, each part in base64. `encryptWithAuroraPublicKey` reads `OAUTH_PUBLIC_KEY_PATH`; `decryptWithAuroraPrivateKey` reads `OAUTH_PRIVATE_KEY_PATH`. The decrypt returns `null` only for a non-string input. A malformed or tampered payload throws (crypt.ts:55-82), because GCM verifies the auth tag.
- **Write pipeline.** `sanitizeRecord` visits only keys present in the payload (`sanitize-record.function.ts:94`). It normalizes a nullable `''` to `null` before `validate` (`:169`). Every generated write path (create, update-by-id, upsert, create-many) runs it once per request through `@ApplySchema`/`@Sanitize`.
- **Read masking.** `format()` returning `undefined` masks on every formatted read, including relation recursion. `MASKED_PROPERTY_TYPES` (`masked-property-registry.ts:15`) drives the query guard. On the generator side, `isMaskedReadProperty` (`property-predicates.ts:69`) drives four surfaces at once: the fragment (`graphql.ts.eta`), list columns (`columns.ts.eta`), the forced-nullable SDL output (`graphql.eta`), and the two generation refusals in `back.handler.ts` (`getRaw` not excluded; `isI18n` under the embedded strategy).

## Goals / Non-Goals

**Goals:**

- One declaration in the YAML (`type: encrypted`) yields ciphertext at rest, masking on every read, rejection in query statements, and a write-only form input. No per-module code.
- Server-side code recovers the plaintext through the repository plus `Crypt.decryptWithAuroraPrivateKey`, the same pattern `secret` already uses for raw reads.
- `secret` and `password` behave exactly as before.

**Non-Goals:**

- A decrypting read path, a decorator, or a helper that returns plaintext. The consumer (T-129) calls `decryptWithAuroraPrivateKey` where it sends the credential.
- Search, filter or sort over an `encrypted` column. The ciphertext is non-deterministic, so none of them has a meaning.
- The out-of-scope items listed in proposal.md (Impact).

## Decisions

### D1 — A new type, not an encrypting `secret`

`encrypted` is a separate type. `secret` keeps persisting verbatim.

Rejected: making `secret` encrypt. Measured, it breaks OAuth. Two flows resolve a token by exact value: `o-auth-revoke-token.service.ts:43` and `o-auth-create-token-refresh.service.ts:147` both query `where: { token: { eq } }`. `Crypt.encrypt` is non-deterministic, so the stored value would never equal a re-encryption of the presented token, and both lookups would miss every row. It would also require a data migration of every existing plaintext `secret` row, and it would derogate `BR-IAM-USER-001`.

Rejected: per-record keys in tools key-value (`SECRET`). The record would hold a key name pointing into a global table: a hidden relation with no integrity, orphan entries when the record is deleted, and a 64-character key limit.

Rejected: encrypting by hand in each consumer's handlers. The YAML would stop describing the behavior, and the code would repeat in every module that needs it.

### D2 — The handler: `validate` like `secret`, `sanitize` encrypts, `format` masks

`EncryptedTypeHandler` lives in `packages/core-back/src/modules/type-handlers/handlers/encrypted.type-handler.ts` and is registered as `encrypted` in `shared/type-handler.mapper.ts`.

- `validate` copies `SecretTypeHandler.validate`: string check, `maxLength`, optional `rules.minLength`, nullable passthrough. It runs before `sanitize`, so the lengths apply to the plaintext, which is what the YAML author declares.
- `sanitize` returns `Crypt.encryptWithAuroraPublicKey(value)` for a string and returns `null`/`undefined` untouched. It does not re-check absent keys or empty strings: the pipeline already guarantees both (Context, write pipeline). Duplicating them would be a net over a contract the pipeline owns.
- `format()` returns `undefined`.

An empty string on a NON-nullable column reaches `sanitize` only if `validate` let it through (no `minLength` rule). It is then encrypted like any other string. That mirrors `secret`, where a non-nullable `''` is stored as `''`.

### D3 — Masked everywhere by joining the two existing masked sets

`'encrypted'` is added to `MASKED_PROPERTY_TYPES` in core-back and to `isMaskedReadProperty` in the CLI. No new predicate, flag or registry.

- In core-back, the query guard then rejects `encrypted` in `where`, `order` and `aggregation` with the same 403 body as `secret`.
- In the CLI, the fragment, list columns, forced-nullable SDL output and both generation refusals pick it up at once.
- `isSecretProperty` is NOT extended, so the form keeps the control (D6).

Rejected: a CI contract test that keeps the CLI predicate and `MASKED_PROPERTY_TYPES` in sync. There is no incident behind it: both lists have held the same members since they were created. It is recorded as out of scope, not built.

### D4 — CLI mappings: string shapes, `text` column

In `packages/cli/src/generator`:

- `domain/model.ts`: `'encrypted'` joins the `PropertyType` union.
- `domain/config.ts`: `ENCRYPTED: 'encrypted'` in `PROPERTY_TYPE`. `JAVASCRIPT_TYPES`/`JAVASCRIPT_MODEL_TYPES`/`DTO_TYPES` map it to `string`, `SWAGGER_TYPES` to `String`, `GRAPHQL_TYPES` to `GraphQLString`, `DASHBOARD_COLUMN_TYPES` to `STRING`, `QUOTATION_TYPES` to `true`, `UNACCENT_MAP` to `false`. `DRIZZLE_COLUMNS.encrypted` reuses the `text` builder. No `DEFAULT_TYPE_LENGTH` entry: the column has no length.
- Joining `DRIZZLE_COLUMNS` is what makes the type valid in `VALID_PROPERTY_TYPES`, so `schema-loader.ts` and the sheets validators accept it without their own edit.
- `domain/schema-loader.ts`: the `type === 'encrypted'` branch of `throwUnknownPropertyType` becomes unreachable and is deleted, together with the comment that names `encrypted` as its example.
- `domain/property-validators.ts`: `encrypted` joins `LENGTH_BEARING_TYPES`, so a declared `maxLength` also limits the client input, on the plaintext.
- `domain/property-mappers.ts`: `encrypted` joins `STRING_TYPES_REQUIRING_MIN_LENGTH`, like `secret`, so a declared `minLength` reaches the field schema's `rules`.
- `utils/mocker.ts`, `domain/property-pick-model.ts`, `domain/property-width.ts`, `domain/column-width.ts`: add `case 'encrypted'` wherever `case 'secret'` exists, with the same result.
- `domain/relation-search-eligibility.ts`: `encrypted` is NOT text-shaped. Searching ciphertext has no meaning, and the query guard would reject it anyway.

The column is `text` because the ciphertext grows well beyond the plaintext. With the 2048-bit RSA key the CLI generates (`packages/cli/src/commands/keys/index.ts`, `modulusLength: 2048`) the wrapped key alone is 256 bytes, 344 base64 characters. A 200-character plaintext yields about 655 characters in total, so a `varchar(255)` would truncate or reject. `tools_key_value.value` already stores the same ciphertext format in a `text` column.

### D5 — Field-schema emission needs no template change

The field-schema generator passes the YAML type through (`makeScalarEntry`), as it does for `secret` and `password`. A CLI test pins that the emitted entry is `type: 'encrypted'` with the declared `nullable` and `maxLength`.

### D6 — The form: masked input, omit-on-empty in edit, conditional `required`

The only existing precedent for "empty in edit means keep" is hand-written: `account-form.component.ts:873-881` removes an empty `password` from the payload in edit mode. The generic form template (`__module_name__-form.component.ts.eta`, `submit()` around lines 546-591) has no such branch. This change adds one, scoped to `encrypted`, in both the standalone form and the `-form-embed` variant.

- **Widget.** A new partial `partials/fields/encrypted-field.eta`, dispatched from `form-body.eta` for `type === 'encrypted'`. It emits `<aurora-password-input [showGenerate]="false">` with the external `field-label` and `field-errors` partials, and no `<au-hlm-password-strength>`. The existing `aurora-password-input` already masks the value, offers a show/hide toggle and supports turning the generator off, so no new component is needed. The form template imports `AuroraPasswordInput` when a `password` OR an `encrypted` field is present, and keeps `HlmPasswordStrength` and `passwordRules` gated on `password` only. A form with only `password` fields therefore emits byte-identical output.
- **Payload.** In `submit()`, for each `encrypted` field, when the effective mode (`transportMode() ?? mode()`) is `edit` and the value is empty, the key is removed before `save.emit`. This composes with the existing `createOnly` destructuring and the embedded-i18n branch; the implementation reuses their `rest` binding rather than adding a second emit path.
- **Validator.** For a non-nullable `encrypted` field, the emitted statement is `required(path.<field>, { when: () => (this.transportMode() ?? this.mode()) !== 'edit' })` instead of the bare `required(path.<field>)`. The mode expression is the one the `createOnly` `disabled()` rule already uses.

Rejected: reusing the `createOnly` mechanism. `createOnly` omits the key in edit mode unconditionally and disables the control; `encrypted` must stay editable and omit only when empty.

Rejected: changing the `password` form to the same semantics. No incident asks for it, and the account form already handles its own case by hand.

### D7 — Test strategy and runners (TDD)

Every behavior is written test-first.

- **core-back**, runner `pnpm --filter @aurorajs.dev/core-back test -- <file>`:
  - `handlers/encrypted.type-handler.spec.ts`: `validate`, `sanitize` and `format` in isolation.
  - `functions/sanitize-record.function.spec.ts` and `format-record.functions.spec.ts`: an `encrypted` entry through the real pipeline (encrypts a present key, skips an absent key, keeps `null`, masks on format, masks through a relation).
  - The masked-property guard spec: `encrypted` rejected in `where`, `order`, `aggregation.fields` and `groupBy`.
  - Round trip through the repository (acceptance criteria 2 and 5), in the Drizzle repository spec area. A handler decorated with `@ApplySchema` writes through a real `DrizzleCatalystRepository` over the recording fake `db` that `drizzle-catalyst.repository.spec.ts` already uses. The test reads the persisted value back through the repository, asserts it differs from the plaintext, and decrypts it with `Crypt.decryptWithAuroraPrivateKey`. It then runs an update-by-id without the key and asserts that the update's `SET` never contains it, so the stored value stays byte-identical.
  - Key material comes from `generateKeyPairSync` written to a temporary directory and pointed to by `OAUTH_PUBLIC_KEY_PATH`/`OAUTH_PRIVATE_KEY_PATH`, the same recipe `backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts` uses.
- **CLI**, runner `pnpm cli:test` scoped to the touched spec files: mappings, loader acceptance, field-schema emission, fragment and column exclusion, forced-nullable SDL, both generation refusals, and the form template output (widget, omit-on-empty, conditional `required`, unchanged `password` output). Templates are tested at the `.eta` level, never over generated output.

Rejected for criterion 2: a backend end-to-end test against Postgres. No aggregate declares `encrypted`, and adding a demo module only to host the test was rejected by the owner. The first round trip against a real Postgres column arrives with the first consumer (T-129). The core-back test still exercises the real decorator, the real pipeline and the real repository class.

### D8 — Rollout order

core-back first (handler, registry, masked set), then its workspace build, so any backend compilation sees the handler. The backend links core-back through `workspace:*`, so no install is needed here. A scaffolded project instead resolves the published package: the core-back release is a MINOR bump, and the floor in `scripts/packager/backend/application.mjs` rises to that version, with a comment entry naming the version and this change, following the file's "raised per feature, at its source" convention. A scaffold on the old floor would install a core-back without the handler, and the pipeline would fail fast on the first `encrypted` field. Then the CLI and its build. Then the external JSON-schema publication, which only gates editor validation: the CLI's own loader validates types from `VALID_PROPERTY_TYPES`, independently of SchemaStore. Then the docs, the skill registry and the scaffold mirror (`node scripts/packager/publish.mjs`, per `HR-ARTIFACTS-001`). No regeneration of an existing module is needed, because no YAML declares `encrypted`.

## Risks / Trade-offs

- **[Key rotation makes values unrecoverable]** Encryption uses the RSA pair that signs OAuth JWTs (`OAUTH_PUBLIC_KEY_PATH` / `OAUTH_PRIVATE_KEY_PATH`). Rotating it, or a deploy that ships a different pair, turns every stored `encrypted` value into ciphertext nobody can decrypt; `decryptWithAuroraPrivateKey` throws. tools key-value `SECRET` carries the same limit today. → Documented in the types reference, the field-schema reference and `TYPE-HANDLERS.md`. Rotation tooling and a dedicated key pair stay out of scope until an incident asks for them.
- **[Decrypt throws on bad data]** A tampered or foreign-key ciphertext throws instead of returning `null`. → Intentional: a silent `null` would send an empty credential to a third party. The docs tell consumers to let the error surface.
- **[No search over the column]** Filters, sorts and relation display over an `encrypted` field are impossible by construction. → Intended; the query guard makes a mistaken reference fail with a 403 instead of returning wrong rows.
- **[A cleared value cannot be cleared from the form]** An empty input in edit mode means "keep". Clearing a stored credential needs an explicit API call with `null`. → Out of scope (proposal.md, Impact); no consumer needs it yet.
- **[Payload size]** Each value grows about 3.3 times at 200 characters, and by a fixed ~390 characters (wrapped key, IV, tag, separators) for short values. → Irrelevant at credential sizes; the `text` column has no limit.

## Migration Plan

No data migration: no YAML declares `encrypted`, so no column changes. Deploy per D8. Rollback is removing the type from core-back and the CLI; while no aggregate uses it, nothing persisted depends on it. Once T-129 stores values, a rollback would leave ciphertext in a `text` column that the plain type cannot read, which is why rollback is only safe before the first consumer ships.
