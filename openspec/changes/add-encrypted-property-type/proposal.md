## Why

T-129 (legal-entity mailbox credentials; PRD IAG7 F13 asks for "credenciales cifradas") needs a per-record value that the server can recover in clear and send to a third party. No existing property type fits:

- `password` stores a bcrypt hash. It is one-way: the server can only compare it, never recover it.
- `secret` is masked on read but persisted **verbatim, in clear** (`BR-IAM-USER-001`).
- tools key-value `SECRET` encrypts at rest, but it is global configuration, not a column of an aggregate.

The archived change `2026-07-26-retire-encrypted-type-and-fail-fast-unknown-types` removed a handler-less `encrypted` that stored plaintext under a name that promised encryption. Its "Out of scope" section deferred a real encrypted type "to be proposed later on its merits". This change is that proposal, now backed by a concrete consumer.

## What Changes

- **New YAML property type `encrypted`**: encrypted at rest, masked on every read, decryptable only by server-side code. `secret` and `password` do not change.
- **core-back (`packages/core-back`)**: a new `EncryptedTypeHandler`, registered in `type-handler.mapper.ts`.
  - `validate` is string-shaped, like `secret`. `maxLength` applies to the **plaintext**. A nullable `null`/`undefined` passes. There is no implicit length floor.
  - `sanitize` encrypts with `Crypt.encryptWithAuroraPublicKey`. `null`/`undefined` pass through untouched.
  - `format()` returns `undefined` unconditionally.
  - `encrypted` joins `MASKED_PROPERTY_TYPES`, so the masked-property query guard rejects it in `where`, `order` and `aggregation` with a 403, with no further wiring.
- **CLI generator (`packages/cli`)**:
  - `encrypted` becomes a recognized `PropertyType`. Every type-keyed map gets a string-shaped entry, like `secret`.
  - The Drizzle column is `text`, never `varchar(255)`: the ciphertext of a 200-character plaintext is about 655 characters.
  - The load-time remedy that calls `encrypted` "retired" is removed.
  - `encrypted` joins `isMaskedReadProperty`. It is therefore omitted from GraphQL fragments and list columns, and its SDL output field is forced nullable. The existing generation refusals for a masked property (`getRaw` not excluded; `isI18n` under the embedded strategy) now also cover it.
  - The form keeps an `encrypted` control as a write-only input. In edit mode, an empty value omits the key from the update payload, so the stored value stays untouched. The client-side `required` validator does not block an empty value in edit mode. The `password` form behavior does not change.
- **aurora-json-schema (separate repository)**: `"encrypted"` is re-added to the `type` enum of `aurora-2.0.json`, and the updated version is published to SchemaStore.
- **Docs**: the `catalyst-schema` types reference and the `catalyst-field-schema` reference document `encrypted` and contrast it with `secret` and `password`. The skill registry and the scaffold mirror are regenerated.

## Capabilities

### New Capabilities

- `encrypted-property-type`: the generator's support for `encrypted` (vocabulary membership, string-shaped mappings, `text` column, verbatim `type: 'encrypted'` field-schema emission) and its end-to-end contract: ciphertext at rest, masked on every read, recoverable only server-side through the repository, byte-identical when an update omits it. One capability per property type is the established organization (`secret-property-type`, `datetime-property-type`).

### Modified Capabilities

- `schema-pipeline`: adds the `encrypted` type-handler requirement (validate, encrypting `sanitize`, masking `format`).
- `masked-property-query-guard`: the set of masked types referenced by the query-statement rejection grows from `secret`/`password` to `secret`/`password`/`encrypted`.
- `field-schema-generator`: `encrypted` stops being the excluded example of a handler-less type. It is recognized and backed by `EncryptedTypeHandler`. The "retired `encrypted`" load-time remedy scenario is removed.
- `frontend-graphql-documents`: the masked-on-read fragment exclusion covers `encrypted`.
- `frontend-module-generator`: `encrypted` is excluded from list columns and kept in the form. A new requirement covers its write-only widget and the omit-on-empty edit payload.
- `secret-property-type`: the three generation rules keyed on "a masked property" (forced-nullable SDL output, `getRaw` refusal, embedded-i18n refusal) name `encrypted` alongside `secret` and `password`.

## Business rules affected

- `BR-IAM-USER-001` — mantiene. `secret` keeps persisting verbatim. `encrypted` is a separate type, so the rule's statement stays true.
- `BR-OAUTH-ACCESSTOKEN-002` — mantiene. OAuth tokens stay `secret`. Their lookups by value keep working, because `secret` does not encrypt.

No aggregate declares `encrypted` yet. The first consumer (T-129, `business-partner-portal`/legal-entity) will own the business rule for its credentials. No new rule is created here.

## Harness rules applicable

- `HR-ARTIFACTS-001` (informational) — COMPLY. The change edits `scripts/packager/backend/application.mjs` (the scaffold's core-back version floor). The skill docs edited here also have a tracked copy in the scaffold mirror (`packages/cli/src/templates/**`). The mirror is regenerated with `node scripts/packager/publish.mjs` in the same change, so the drift gate stays green and no tracked artifact drifts.

No other active rule governs the touched paths. The rest of the change touches `packages/core-back`, `packages/cli`, `.claude/skills` and `backend/.claude/skills`, none of which match a `byPath` pattern.

## Impact

- **core-back**: new handler plus its spec, mapper registration, `MASKED_PROPERTY_TYPES`, `TYPE-HANDLERS.md`. The backend consumes it through `workspace:*` after a workspace build. A scaffolded project consumes the published package, so the release is a MINOR bump and the scaffold's floor in `scripts/packager/backend/application.mjs` rises to it.
- **CLI**: `model.ts`, `config.ts`, predicates, validators, mappers, mocker, pick-model, width helpers, schema loader, the form-component templates (standalone and embed) and a new form field partial. It needs a build before any regeneration.
- **aurora-json-schema**: `aurora-2.0.json` enum, a positive fixture, and a SchemaStore publication.
- **Runtime dependency**: encryption uses the same RSA key pair that signs OAuth JWTs (`OAUTH_PUBLIC_KEY_PATH` / `OAUTH_PRIVATE_KEY_PATH`). Rotating that pair makes existing `encrypted` values unrecoverable. tools key-value `SECRET` has the same limit today.
- **No migration**: no YAML in this repository declares `encrypted`.
- **Out of scope** (no incident behind them): key rotation, a dedicated encryption key pair, clearing a stored value from the form, any change to the `password` form, and a CI contract test that keeps the CLI predicates in sync with core-back `MASKED_PROPERTY_TYPES`.
