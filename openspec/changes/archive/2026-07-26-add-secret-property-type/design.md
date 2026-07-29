# Design — add-secret-property-type

Decisions below were **closed with the user** before proposal. They are recorded, not reopened.

## Context

Three repos participate. The dependency arrow points from consumer to producer:

```
aurora-json-schema  ──enum──▶  (validation only, no runtime)
aurora-core-back    ──link:──▶  aurora-catalyst/backend   (SecretTypeHandler, runtime masking)
aurora-catalyst-cli ──dist──▶  aurora-catalyst (regen)     (type mapping + frontend omission)
```

`aurora-core-back` is consumed by the backend via `link:` (live, no publish needed for local dev), the CLI via its built `dist/`. This split mirrors the i18n saga: a lightweight change in `aurora-core-back` (the service/handler) plus the principal change here in the CLI (the codegen).

## D1 — `SecretTypeHandler` contract (authored in `aurora-core-back`)

`secret` is `varchar` on write, masked on read. The handler:

```ts
export const SecretTypeHandler: TypeHandler = {
  validate(value, options) {
    // byte-for-byte mirror of VarcharTypeHandler.validate:
    // nullable passthrough, typeof string check, maxLength, optional rules.minLength
  },
  // NO sanitize — see rationale below.
  format(): unknown {
    return undefined; // never return a secret value (identical to password.format)
  },
};
```

- **`format` → `undefined` unconditional.** Same body as `password.type-handler.ts` `format()`. `@Format` (read handlers) and `@ApplySchema`/`@Sanitize` (write handlers that also format the return) call this and drop the field from the response. Server-side flows that legitimately need the raw value bypass `@Format` by reading straight off the repository (`iam-find-user-by-username-password.service.ts` reads `user.password` raw via `repository.find()`), so masking the response does **not** block TOTP verification.
- **`validate` mirrors `varchar`** (not `password`). `password.validate` enforces `minLength ?? 8`; a Base32 TOTP secret is not a human password and must not inherit an 8-char password floor. So `secret.validate` copies `varchar.validate`: `nullable` passthrough, `typeof === 'string'`, `maxLength`, and an OPTIONAL `rules.minLength` (undefined by default). The stored column is a `varchar`, so write-validation parity with `varchar` is the correct contract.
- **NO `sanitize` (decision, justified).** `password.sanitize` bcrypt-hashes — a one-way transform. A `secret` must survive **verbatim** so it can be read back and fed to the HMAC (RFC 6238). Two options were on the table:
  1. **Omit `sanitize` entirely** (chosen). The pipeline leaves the value untouched. The absence of the method *is* the contract: "a secret is stored exactly as written."
  2. Identity `sanitize` (`value => value`) or `varchar`'s trimming `sanitize`. Rejected: an identity method is dead weight vs. omission (behaviorally identical), and `varchar`'s `.trim()` is a real transformation — harmless on Base32 (no interior whitespace) but it muddies the "verbatim" guarantee for a security-sensitive field. If input hygiene on write ever becomes a concern, a trim-only variant is a clean future addition; today, verbatim is the safest default.

  The unit spec therefore asserts `SecretTypeHandler.sanitize` is `undefined`.

## D2 — CLI: `secret` maps like `varchar`, never like `password`

Across every type-keyed table in `src/generator/domain/config.ts` and siblings, `secret` gets the SAME value as `varchar`:

| Facet | `secret` value | Source |
| --- | --- | --- |
| `PropertyType` union (`model.ts`) | `'secret'` member | add to union |
| `PROPERTY_TYPE` enum (`config.ts`) | `SECRET: 'secret'` | add const |
| `JAVASCRIPT_TYPES` / `JAVASCRIPT_MODEL_TYPES` / `DTO_TYPES` | `string` | mirror `varchar` |
| `GRAPHQL_TYPES` | `GraphQLString` | mirror `varchar` |
| `SWAGGER_TYPES` | `String` | mirror `varchar` |
| `DRIZZLE_COLUMNS` | `varchar('<col>', { length: maxLength ?? DEFAULT_TYPE_LENGTH.varchar })` | reuse `varchar` builder |
| `DASHBOARD_COLUMN_TYPES` | `STRING` | mirror `varchar` |
| `QUOTATION_TYPES` | `true` | mirror `varchar` |
| `UNACCENT_MAP` | `false` | secret is not searched (omitted from read surface) |
| `DEFAULT_TYPE_LENGTH` | `255` (or none) | mirror `varchar` |
| mocker / pick-model / width helpers | same group as `varchar` | grep-driven, see tasks |

**Do NOT reuse `password`'s row** anywhere: `password` has `QUOTATION_TYPES.password === true` (same), but its `DRIZZLE_COLUMNS.password` uses `DEFAULT_TYPE_LENGTH.password` and its whole identity signals hashing. `secret` is a `varchar` clone with a masked read, nothing more. The enumerated touch points are found by grepping the `'password'` / `'varchar'` keys across `src/generator/**` (config.ts, model.ts, column-width.ts, property-validators.ts, property-width.ts, property-pick-model.ts, utils/mocker.ts) — every map keyed by type gets a `secret` entry.

## D3 — Frontend read-surface omission: a dedicated exclusion, NOT a change to `isAllowProperty`

The omission must hit exactly three generated read surfaces and **nothing on the backend** (writes stay open):

1. **Fragment** — `frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta`, the `fragment <Aggregate>Fields` loop (currently gated per-property by `it.predicates.isAllowProperty(...)`).
2. **List columns** — `frontend/module/__module_name__/__module_name__.columns.ts.eta`, the `allowedProperties` chain (`getGridFieldsProperties(...).filter(isAllowProperty)`).
3. **Form fields** — `getFormDetailFieldsProperties` / `getFormGroupFieldsProperties` in `src/generator/domain/property-filters.ts`, consumed by `*-form.component.ts.eta` / `*-form-embed.component.ts.eta` / `view-frame.eta`.

**Chosen mechanism: a single dedicated predicate `isSecretProperty(p) => p.type === 'secret'`, applied as an explicit exclusion at those three points** (fragment loop guard, columns `.filter`, and the two form-field filters).

**Rejected: adding `p.type !== 'secret'` inside `isAllowProperty`.** `isAllowProperty` is not frontend-only — it decides property inclusion in contexts that DO need the secret written (it feeds allow-checks the write side reads). A global carve-out there risks suppressing `secret` from backend write inputs, contradicting the "write side unchanged" decision. A dedicated predicate keeps the blast radius to the three read surfaces and reads self-documenting at each call site.

The nested-relation sub-selection loops in the fragment template (the m2m block and the many-to-one / one-to-one nav block) iterate the TARGET aggregate's properties — those must apply the SAME `isSecretProperty` guard, so a `secret` on a related aggregate (e.g. `account.user`) is also omitted from the parent's fragment. This is the codegen twin of D5's runtime relation recursion.

## D4 — Field-schema emission needs no template change

`iam-user.field-schema.ts` already emits `type: 'password'` for the password field and `type: 'varchar'` for varchars — the field-schema generator passes the YAML `type` string through **verbatim**. Once `secret` is a recognized `PropertyType` (so the loader/validators accept it), a `type: secret` YAML field emits `{ name: '…', type: 'secret', … }` with zero template edits, and core-back's `typeHandlers['secret']` picks it up at runtime. *Verify* this passthrough during apply (the `password` precedent makes it near-certain); if the generator maps `type` through a table instead, add `secret → 'secret'` there. No `field-schema-generator` capability delta is required for this reason.

## D5 — Write side unchanged; `@Format` relation recursion covers `account.user`

The SDL create/update inputs, DTOs, and the Drizzle column for a `secret` field are byte-identical to `varchar` (D2). Writing a secret over the API stays allowed. On read, `formatRecord` (`format-record.functions.ts`) recurses through `relation` entries in the `FieldSchema`, so any handler that eager-loads `account.user` masks the nested `secret` fields automatically — no per-relation wiring. This is asserted as a scenario in the `secret-property-type` spec.

## D6 — Capability split (why three)

Follows the `datetime-property-type` precedent exactly:

- The property-type mapping layer has **no** owning spec, so the cohesive, type-intrinsic behavior (mappings + field-schema emission + the security guarantee) is a **NEW** capability `secret-property-type` — just as `datetime-property-type` was created new rather than folded into `field-schema-generator`.
- The two mechanisms the type merely *participates in* already have specs, so they each gain an **ADDED** requirement describing their local carve-out: `frontend-graphql-documents` (fragment selection) and `frontend-module-generator` (columns + form fields). Mirrors datetime touching both `datetime-property-type` and `frontend-module-generator`.

`backend-module-generator` needs no delta: the backend emits `secret` as a `varchar` column/DTO/SDL (D2), which is just the type mapping owned by `secret-property-type`.

## D7 — Multi-repo orchestration

Order is load-bearing (a regen before the handler exists would mask nothing; a regen before the enum accepts `secret` would fail YAML validation):

1. **`aurora-core-back`** — author the `SecretTypeHandler` + spec + registration via its own openspec change; `pnpm test` (jest). Visible to the backend immediately through `link:` (no publish for local verification). A **`npm publish` of `aurora-core-back` remains pending** — same open item already tracked for the i18n-embedded-service change; note it, do not block on it.
2. **`aurora-json-schema`** — add `secret` to the enum.
3. **`aurora-catalyst-cli`** — type maps + frontend omission; `pnpm test` (Mocha, scoped during dev, FULL `pnpm test` at the end because `posttest` runs lint). **Rebuild `dist/` before the consumer regen** (dev entry loads commands from `dist/`).
4. **`aurora-catalyst`** (consumer, phase 2) — `user.aurora.yaml` → `type: secret` on the two fields; regen `iam/user`; verify boot + `iamGetUsers` returns `undefined` for both; retire the two fields from the hand-trimmed `user.graphql.ts` (the new fragment omits them automatically). Details in `briefings/aurora-catalyst.md`.

## D8 — No database migration

`twoFactorAuthenticationSecret` and `rememberToken` are `varchar` today; `secret` also emits a `varchar` column of the same length (D2). The Drizzle schema for `iam/user` is therefore **byte-identical** before and after the type change — no column DDL, no migration, no `tools`/migrations script. Verify by diffing the regenerated `iam-drizzle-user.schema.ts` against `HEAD` (expected: no change).

## D9 — Regression guard + business rule

- **Field-schema pin test** (consumer, `aurora-catalyst/backend`) mirroring `o-auth-application.field-schema.spec.ts` (which pins `secret` field as `type: 'password'`): a spec asserting `IamUserFieldSchema` declares `twoFactorAuthenticationSecret` and `rememberToken` as `type: 'secret'`, so a future edit that regresses either back to `varchar` fails loudly instead of silently re-opening the leak. Note the `@ApplySchema` decorator-at-import gotcha — mock the `@app/iam/account` barrel to an inert stub, same as the o-auth spec mocks `@app/o-auth/client`.
- **Optional e2e** (consumer, `backend/test/acceptance/iam/`) asserting `iamGetUsers` / `iamFindUserById` return `null`/absent for both fields under a valid `iam.user.get` — via `catalyst-backend-testing` conventions (`dPermissions.all` seed for the `@Auth` endpoint).
- **`BR-IAM-USER-001`** promoted post-archive in the consumer (proposal "Business rules affected").

## D10 — Scope extension: the fragment/columns omission also covers `password` (user-approved, mid-implementation)

**Approved by the user during scope review of the CLI implementation, extending D3.** D3 shipped the frontend read-surface omission scoped to `secret` only. Mid-implementation the user flagged that `password` has the exact same read-side guarantee `secret` does — core-back's `password.type-handler.ts` `format()` also returns `undefined` unconditionally (`BR-OAUTH-APPLICATION-001`, hash-and-mask) — yet the fragment and list-columns templates kept selecting `password` scalars anyway. Selecting a field that is *guaranteed* to come back `undefined` is dead weight on the wire and is the root cause of the manual `// SECURITY password` fragment trims already catalogued as "DIVERGENCIAS INTENCIONALES" in the `static-graphql-documents` archive memo (the same class of manual trim this whole change eliminates for `secret`). Extending the omission to `password` closes that gap at the source instead of leaving it as a second, still-manual carve-out.

**The asymmetry is deliberate, not an oversight:** `password` MUST still be emitted into forms. A `secret` never needs to be typed by a human (it's an opaque server-managed token — TOTP secret, API key); a `password` is exactly the field a create/edit form exists to collect. Excluding it from forms would break account/credential creation. So:

| Surface | `secret` | `password` |
| --- | --- | --- |
| Fragment (own + nested relation sub-selections) | excluded | **excluded (NEW)** |
| List columns | excluded | **excluded (NEW)** |
| Detail/create form fields | excluded | **stays emitted (unchanged)** |
| Write input (create/update DTO + SDL) | stays emitted (D5) | stays emitted (unchanged) |

**Mechanism:** a second predicate, `isMaskedReadProperty(p) => p.type === 'secret' || p.type === 'password'` (`property-predicates.ts`), used ONLY at the two surfaces where the asymmetry does NOT apply (fragment, columns) — replacing the `isSecretProperty` guard installed there under D3. The form-field filters (`getFormDetailFieldsProperties` / `getFormGroupFieldsProperties`) keep the narrower `isSecretProperty` guard unchanged, so `password` continues to reach forms while `secret` does not. Same rationale as D3 for NOT touching `isAllowProperty`: this is a dedicated, surface-scoped predicate, not a global type-based carve-out.

**No change to `PropertyType`, the type-keyed mapping tables (D2), core-back, or json-schema** — `password` already existed as a recognized type before this change; only the CLI's frontend read-surface selection logic is extended to recognize it as masked-on-read too.
