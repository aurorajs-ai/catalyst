## Why

`IamUser.twoFactorAuthenticationSecret` (Base32 TOTP secret) and `IamUser.rememberToken` are declared `type: varchar` today. A plain `varchar` has no read-side protection, so both fields travel **in full** to any holder of `iam.user.get` — over GraphQL, REST, or any relation that eager-loads a user (`account.user { … }`). This is exactly follow-up #3 (PRIORITARIO) of the `2026-07-25-static-graphql-documents` archive memo: the manual fragment trim shipped there only protects the **generated frontend**, not any other API client.

The existing `password` type does **not** solve this. `password` couples two concerns: it bcrypt-**hashes** on write (`sanitize`) AND masks on read (`format`). A hash is one-way — correct for a password (you only ever `compareSync`), fatal for a TOTP secret. TOTP verification (RFC 6238) needs the **raw Base32 secret** to recompute the HMAC; a bcrypt hash of it is useless. What these fields need is the read-side half of `password` **without** the write-side transformation: masked on read, stored verbatim.

The proven internal pattern already exists: server-side flows that legitimately need the raw value read it straight off the repository, bypassing the `@Format` decorator entirely (`iam-find-user-by-username-password.service.ts` reads `user.password` raw via `repository.find()` to `bcrypt.compareSync`). A future TOTP verifier reads `twoFactorAuthenticationSecret` the same way.

This change delivers the **generator + core-back capability** (phase 1): a new `secret` property type. The consumer migration of the two `iam/user` fields and the regen happen in `aurora-catalyst` (phase 2), and require this CLI (and the linked `aurora-core-back`) to be built first.

## What Changes

- **NEW property type `secret`** — a masked-on-read string. Stored, validated, written, and persisted exactly like `varchar`; the ONLY difference from `varchar` is that a `secret` value is **never returned on any read surface**.
  - **Backend, core-back (`aurora-core-back`):** a new `SecretTypeHandler` whose `format()` returns `undefined` unconditionally (identical to `password.format`), `validate()` mirrors `varchar` (string / `maxLength` / `nullable` / optional `minLength` rule), and which deliberately has **no `sanitize`** — the raw value persists byte-for-byte so a server-side flow can read it back for HMAC. Registered in `type-handler.mapper.ts` (18th handler). Authored via core-back's OWN mirror openspec change (see below), not this one.
  - **json-schema (`aurora-json-schema`):** `secret` added to the `type` enum of `aurora-2.0.json` so YAML declaring `type: secret` validates.
  - **CLI (`aurora-catalyst-cli`):** `secret` recognized as a `PropertyType`, mapped **exactly like `varchar`** across every type-keyed table (TS string, GraphQL `GraphQLString`, Swagger `String`, DTO `string`, Drizzle `varchar` with `DEFAULT_TYPE_LENGTH` fallback, dashboard `STRING`, `QUOTATION_TYPES` `true`, `UNACCENT_MAP` `false`, plus `PROPERTY_TYPE` enum, mocker, pick-model, width helpers). The generated `*.field-schema.ts` emits `type: 'secret'` verbatim (no template change — the field-schema generator already passes the YAML type through, same as `password`), so core-back's handler masks it at read.
  - **CLI — frontend READ-surface omission (the security-defining behavior):** a `secret`-typed property is **omitted** from (1) the `<Aggregate>Fields` GraphQL fragment, (2) generated list columns, and (3) generated detail/create form fields. A `secret` value therefore never reaches the frontend wire nor the UI. This eliminates at the source the class of manual `// SECURITY` fragment trims catalogued as "DIVERGENCIAS INTENCIONALES" in the static-graphql-documents archive memo.
- **Write side unchanged.** The SDL create/update inputs, DTOs, and Drizzle column for a `secret` field are byte-identical to a `varchar` field — writing a secret over the API stays allowed; only reads are masked. `@Format` recurses into relations (`format-record.functions.ts`), so `account.user { … }` inherits the masking with zero extra wiring.

## Capabilities

### New Capabilities

- `secret-property-type`: the generator's support for the new `secret` property type — its TS / GraphQL / Drizzle / DTO / Swagger / dashboard mappings (all mirroring `varchar`), `PROPERTY_TYPE` enum membership, mocker and width classification, `type: 'secret'` field-schema emission, and the defining security guarantee that a `secret` value never appears on any generated frontend read surface (fragment, columns, form). Introduced as a NEW capability rather than a delta because no spec owns the property-type mapping layer — the exact precedent set by `datetime-property-type`.

### Modified Capabilities

- `frontend-graphql-documents`: the `<Aggregate>Fields` fragment selection gains a `secret` carve-out — a `secret`-typed scalar is never emitted into the fragment (nor into any nested relation sub-selection), so no read document ever requests it.
- `frontend-module-generator`: the list-column emission and the detail/create form-field emission both exclude `secret`-typed properties.

### Out of scope for this capability (`aurora-core-back` mirror change)

- The `SecretTypeHandler` implementation + its unit spec + `type-handler.mapper.ts` registration land in `aurora-core-back` via its **own** lightweight openspec change (mirroring `2026-07-23-add-core-i18n-embedded-service`). This CLI change depends on that handler existing; the two are applied together in the ordered task list. This proposal documents the handler contract (design.md D1) but does not author core-back's spec.

## Business rules affected

- **NEW `BR-IAM-USER-001`** — "Los campos sensibles del usuario (`twoFactorAuthenticationSecret`, `rememberToken`) se enmascaran en toda lectura y solo se leen crudos server-side vía repositorio". Mask-only analogue of `BR-OAUTH-APPLICATION-001` (which is hash-**and**-mask). The rule belongs to the **consumer** catalog (`aurora-catalyst`, `blueprint/iam/business-rules/user.md`, which does not exist yet — promote creates it) and is crystallized with `/business-rules:promote` after phase 2 (YAML migration + regen) is archived. Declared here so the intent is traceable from this change.

## Out of scope (known adjacent risks, NOT fixed here)

- **`type: encrypted` footgun.** `encrypted` is already in the `aurora-2.0.json` enum AND wired across the CLI type maps (TS `string`, Drizzle `text`, etc.), but **no `encrypted` handler exists in core-back** — declaring `type: encrypted` today silently stores plaintext with zero encryption (a no-op that reads as security). This is a separate defect; it gets its own follow-up change and is **not** touched here. Listed so a reviewer does not mistake `secret` for a fix of `encrypted`.
- **Consumer phase-2 migration** (edit `user.aurora.yaml`, regen `iam/user`, retire the two fields from the hand-trimmed `user.graphql.ts`) is specified in `briefings/aurora-catalyst.md` and executed as tasks, but the business-rule promotion and any e2e verification run in the consumer repo.
