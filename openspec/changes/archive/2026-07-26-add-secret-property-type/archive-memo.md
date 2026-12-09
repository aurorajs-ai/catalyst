# Archive Memo: add-secret-property-type

**Archived:** 2026-07-26

## What Changed

A new property type `secret` — a masked-on-read string — was added end-to-end across the three producer repos plus the consumer migration:

1. **`aurora-core-back`** (own mirror change, `add-secret-type-handler`, archived alongside this one): `SecretTypeHandler` registered as the 18th type handler. `validate()` mirrors `varchar` (string / `maxLength` / `nullable` / optional `minLength`); `format()` returns `undefined` unconditionally (same body as `password.format`); deliberately **no `sanitize`** — the value persists byte-for-byte so a server-side flow can read it back raw (e.g. a future TOTP HMAC verifier).
2. **`aurora-json-schema`**: `secret` added to the `type` enum in `aurora-2.0.json`.
3. **`aurora-catalyst-cli`** (this change): `secret` recognized as a `PropertyType`, mapped identically to `varchar` across every type-keyed table (TS, GraphQL, Swagger, DTO, Drizzle, dashboard, quotation, unaccent, width, mocker, pick-model). `*.field-schema.ts` emits `type: 'secret'` verbatim (no template change needed — the field-schema generator already passes the YAML type through).
4. **Frontend read-surface omission (the security-defining behavior)**: a `secret`-typed property is omitted from the `<Aggregate>Fields` GraphQL fragment (own scalar AND nested relation sub-selections), from generated list columns, and from generated detail/create form fields. Write side (create/update DTOs, SDL inputs, Drizzle column) stays byte-identical to `varchar`.

### D10 — scope extended to `password` mid-implementation (user-approved)

`password`'s `format()` also returns `undefined` unconditionally (`BR-OAUTH-APPLICATION-001`, hash-and-mask), yet the fragment and list-columns templates still selected `password` scalars — dead weight on the wire, and the root cause of the manual `// SECURITY` fragment trims catalogued in the `static-graphql-documents` archive memo. The omission was extended to `password` via a second predicate `isMaskedReadProperty` (`secret` OR `password`), applied ONLY at the fragment and columns surfaces. **Forms keep the narrower `isSecretProperty` guard** — a `password` is exactly the field a create/edit form exists to collect (asymmetry is deliberate, not an oversight; a `secret` is an opaque server-managed token that never needs a human-facing input).

| Surface | `secret` | `password` |
| --- | --- | --- |
| Fragment (own + nested relation) | excluded | excluded (NEW) |
| List columns | excluded | excluded (NEW) |
| Detail/create form fields | excluded | stays emitted (unchanged) |
| Write input (create/update DTO + SDL) | stays emitted | stays emitted (unchanged) |

## Consumer Migration Executed (`aurora-catalyst`)

- `blueprint/iam/user.aurora.yaml`: `twoFactorAuthenticationSecret` and `rememberToken` changed from `type: varchar` to `type: secret`.
- Regenerated `iam/user` (back + front) plus the frontend of every other module whose emitted fragment/columns changed under the D10 `password` extension: `o-auth/application`, `o-auth/client`, `hub/app`, `iam/account` (front only). The `o-auth/application-client` m2m pivot has no standalone `.aurora.yaml` and its frontend data-access is already skipped in `detailMode: dialog`; its leftover `secret`-adjacent selection was orphaned dead code and hand-stripped.
- `iam-drizzle-user.schema.ts` diffed clean against `HEAD` for the two touched columns (D8: no DB migration needed — `secret` emits the same `varchar` column).
- Retired the two fields (and the now-obsolete `// SECURITY` comment) from the hand-trimmed `iam/user/data-access/user.graphql.ts`, converging with the new automatic omission; same convergence applied to `iam/account`'s nested `user{}` block via a manual surgical edit (its `.origin` mixed the good hunk with unrelated regressions, rejected as a whole).
- Added `iam-user.field-schema.spec.ts` pinning both fields as `type: 'secret'` (RED against pre-regen `varchar`, GREEN after) and pinning `password` unchanged.

**Note on repo pairing**: phases 1–2 of the `SecretTypeHandler` (the actual handler implementation, its unit spec, and `type-handler.mapper.ts` registration) live in the **mirror change in `aurora-core-back`** (`add-secret-type-handler`, archived the same day under `2026-07-26-add-secret-type-handler`), not in this CLI repo. This change only depends on that handler existing at `dist`/`link:` time — it does not author it.

## Verification Performed

- Manual: booted the backend against a live local Postgres, confirmed `Nest application successfully started`, and via GraphQL introspection against the already-running dev instance confirmed `IamUser`'s SDL still exposes both fields on the WRITE side (D5, unchanged).
- **Pending, NOT automated**: an authenticated `iamGetUsers` value-level check that both fields resolve to `undefined`/absent on a real read. This requires a login/JWT flow beyond a cheap introspection check and was left as a manual follow-up — the field-schema pin spec plus `graphql:types` plus introspection give strong indirect coverage in the meantime, but the actual masked-value assertion under a real authenticated query has not been executed.
- CLI: scoped Mocha specs green, then full `pnpm test` (includes lint via `posttest`) green. `pnpm build` refreshed `dist/` before the consumer regen.
- Consumer: `pnpm --filter aurora-back build` green; `pnpm --filter aurora-back test` 55/55 suites for `iam|o-auth|hub` (full suite 311/314, the 2 pre-existing failures in `@app/tools/custom-field-definition` confirmed unrelated). Frontend `graphql:types` and `ng build` green (only the pre-existing initial-bundle budget warning).
- Security gate (`/security-review`, fresh context): run — the diff touches the security surface (secret masking, `iam/user` sensitive fields). No blocking findings.
- Verification gate (`judgment-day`, dual review, fresh context): **APPROVED** — 2 judges, 0 confirmed findings.
- `openspec validate --strict`: passing.

## FOLLOW-UPS pendientes (para futuros changes)

1. **`type: encrypted` footgun (security).** `encrypted` is already in the `aurora-json-schema` enum and wired across the CLI's type maps, but **no `encrypted` handler exists in core-back** — declaring `type: encrypted` today silently stores plaintext with zero encryption, a no-op that reads as security. Not touched by this change; needs its own follow-up so a reviewer never mistakes `secret` for a fix of `encrypted`.
2. **Manual authenticated `iamGetUsers` verification.** Confirm, via a real login/JWT flow, that an authenticated read of `iamGetUsers`/`iamFindUserById` returns `undefined`/absent for `twoFactorAuthenticationSecret` and `rememberToken` — the automated coverage today (field-schema pin + introspection) does not exercise this path end-to-end.
3. **Optional e2e (task 7.6, skipped this session).** `backend/test/acceptance/iam/` asserting the masked read at the HTTP/GraphQL layer under `catalyst-backend-testing` conventions (`dPermissions.all` seed for the `@Auth` endpoint). Left for a follow-up if desired; not blocking.
4. **`npm publish` of `aurora-core-back` remains pending.** Same open item already tracked for the i18n-embedded-service change — `link:` makes the `SecretTypeHandler` visible to the backend for local verification without publishing, but a real release has not been cut.
5. **SDL comment parity on masked fields (nit from judgment-day).** The judge noted the generated SDL could carry a doc-comment on `secret`/`password` fields signaling "masked on read" for API consumers browsing the schema — cosmetic, not a functional gap, left as a nice-to-have.
6. **`BR-IAM-USER-001` not yet promoted.** Task 8.4 (`/business-rules:promote` in the consumer, crystallizing `blueprint/iam/business-rules/user.md`) is intentionally left open — this archive covers the generator + core-back capability and the consumer regen, not the business-rules crystallization step.

## Spec Changes

This change **adds** a new capability and **extends two existing ones**:

- `openspec/specs/secret-property-type/spec.md` — **NEW capability**: `secret` as a recognized `PropertyType`, its varchar-identical mappings, `type: 'secret'` field-schema emission, the frontend read-surface omission guarantee, and the server-side-bypass/relation-recursion masking contract. Precedent: `datetime-property-type` (no existing spec owned the property-type mapping layer).
- `openspec/specs/frontend-graphql-documents/spec.md` — **ADDED**: "masked-on-read scalars (`secret` and `password`) are excluded from the aggregate fragment" (own scalar + nested relation sub-selections, both types).
- `openspec/specs/frontend-module-generator/spec.md` — **ADDED**: "`secret`- and `password`-typed properties are excluded from list columns; ONLY `secret` is excluded from form fields" (documents the deliberate asymmetry).

All delta specs have been merged into the main specs as part of the archive process.
