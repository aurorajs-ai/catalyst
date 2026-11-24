## Why

Anyone holding the `oAuth.accessToken.get` (or `oAuth.refreshToken.get`) permission can query
`oAuthGetAccessTokens` filtered by another account and receive that account's **JWT in clear
text**, directly reusable as a `Bearer` credential — access-token validation is stateless and never
consults `isRevoked` (`jwt-signer.adapter.ts:181` `verifyAccessToken`). The leak is not limited to a
deliberate query: the generated admin list of `o-auth/access-token` already prints the paired
refresh token in a column (`frontend/.../access-token/access-token.columns.ts:84`,
`accessorFn: (row) => row.refreshToken?.token`), and the refresh-token list prints its own token
(`refresh-token.columns.ts:40`). Today the only mitigation is a hand-written `# SECURITY` trim of
one nested field in `refresh-token.graphql.ts:33`, which the codegen re-proposes on every regen.

The cause is declarative: `token` is `type: text` in `blueprint/o-auth/access-token.aurora.yaml:50`
and `blueprint/o-auth/refresh-token.aurora.yaml:45`, so every generated read surface selects it. The
fix is therefore schema-first: `type: secret`, which makes masking **server-side**
(`SecretTypeHandler.format()` returns `undefined`) and protects every API client, not only the
generated frontend.

This materialises option **(a)** of Open Question 1 in
`openspec/changes/harden-generator-emission-contract/design.md:154-180` (product decision taken by
the user on 2026-09-02) and **closes that open question**; the generator change keeps its own scope.

The same regen window also closes the second deferred follow-up of
`openspec/changes/archive/2026-08-31-add-account-impersonation`: `OAuthCreateCredentialService.main`
takes `payload: any`, so TypeScript neither requires `OAuthCredentialGrantTypeEnum` nor catches a
misspelled `'IMPERSONATON'` — it compiles, passes review, and fails at persistence time.

**Grouping justification (one line):** both items harden the same surface — the read masking and the
write typing of the `o-auth` credential surface — and both are settled inside one `o-auth` regen
window, whose bounded-context-scope hazard (`o-auth.seed.ts`, `o-auth.navigation.ts`,
`o-auth-icons.providers.ts` rewritten from a partial view) would otherwise be paid twice.

## What Changes

**Item A — mask the token columns (security, the reason this change exists)**

- `blueprint/o-auth/access-token.aurora.yaml` and `blueprint/o-auth/refresh-token.aurora.yaml`: `token`
  becomes `type: secret` with `maxLength: 2048` (`nullable: false` unchanged).
- `blueprint/o-auth/refresh-token.aurora.yaml`: `front.displayField` moves from `token` to `id` — a
  masked property cannot be a display field, and it is precisely what the access-token list column
  renders today.
- **BREAKING (API read contract):** `OAuthAccessToken.token` and `OAuthRefreshToken.token` stop
  returning a value on every REST and GraphQL read path. Their SDL output fields are re-declared
  **nullable** (`token: GraphQLString`), following the `IamUser.password` precedent
  (`backend/src/@api/iam/user/graphql/iam-user.graphql:41`); without that, a masked non-null field
  makes GraphQL null the whole record with a non-null violation.
- **BREAKING (persistence):** the `token` column changes from `text` to `varchar(2048)` in both
  tables, via one drizzle-kit migration.
- The hand-written `# SECURITY` trim in `frontend/.../refresh-token/data-access/refresh-token.graphql.ts`
  is removed: the codegen now omits the field on its own, so the recurring `.origin` divergence
  disappears at its source.
- Regeneration of `o-auth/access-token` and `o-auth/refresh-token` (back + front) propagates the
  masking to the field-schemas, Drizzle schemas, fragments, list columns and forms.

**Item B — type the credential write payload**

- `OAuthCreateCredentialService.main(payload: any)` becomes
  `main(payload: OAuthCreateCredentialInput)`. This is exactly what the current codegen template
  already emits (`packages/cli/src/templates/codegen/backend/@app/__module_name__/application/create/…service.ts.eta:131`);
  the file on disk is a stale copy of the init-time scaffold. No generator change is needed.
- `input OAuthCreateCredentialInput` is added to the hand-maintained
  `backend/src/@api/o-auth/credential/graphql/o-auth-credential.graphql` (input only, **no**
  `Mutation` field — no public write surface is opened), so the type the generator expects exists.
- The four writers (`PASSWORD`, `REFRESH_TOKEN`, `AUTHORIZATION_CODE`, `IMPERSONATION`) pass
  `OAuthCredentialGrantTypeEnum.<VALUE>` instead of a string literal. `OAuthCredentialGrantTypeEnum`
  is a TS string enum, so a misspelled value stops compiling.

## Capabilities

### New Capabilities

- `oauth-token-confidentiality`: the stored value of an issued OAuth token is never returned by any
  API read surface, while the server-side exact-value lookups that authenticate the refresh and
  revoke flows keep working; and the token columns carry a bounded, declared length.

### Modified Capabilities

- `oauth-token-issuance`: the requirement `OAuthCredential aggregate logs every successful token
  issuance` gains the write-contract obligation — the credential write payload is typed, with
  `grantType` bound to `OAuthCredentialGrantTypeEnum`.

## Out of scope

Named explicitly so nobody folds them in:

- **Hashing the stored refresh token** → separate change `hash-stored-refresh-tokens`. It needs a
  deterministic digest to preserve the exact-value lookup (bcrypt's random salt makes lookup by
  hash impossible), a backfill of live rows, and a review of revocation semantics.
- **Normalising the 10 native Postgres ENUM types** → separate change
  `normalize-native-postgres-enums`.
- **Generator defects** → all fold into the open change `harden-generator-emission-contract`, never
  into this one (Solution mode):
  1. list-cell icons not declared by the list template;
  2. imports of a surface excluded via `excludedFiles` (the very reason
     `OAuthCreateCredentialInput` does not exist today);
  3. **newly found here**: the SDL output field of a masked property (`secret`/`password`) is still
     emitted non-null, which turns masking into a GraphQL non-null violation. It is hand-patched in
     `iam-user.graphql` today and will be hand-patched again by this change.
  4. **newly found during this change's front regen**: `boolean-field.eta`
     (`packages/cli/src/templates/codegen/partials/fields/boolean-field.eta`) emits an HTML comment
     containing literal backtick characters (`` `for` ``, twice) inside the Angular component's
     `template: \`…\`` — a JS/TS template literal. A bare backtick inside a template literal
     terminates it early, so any module with a `boolean` property that goes through a forced
     `catalyst generate front module` hits a hard `SyntaxError: ',' expected` and the WHOLE front
     generation aborts (exit 1) before emitting the `*-form.component.ts` file (and anything queued
     after it). Verified reproducing on both `o-auth/access-token` and `o-auth/refresh-token`
     (both declare `isRevoked: boolean`) during task 3.2 of this change's `tasks.md`. The bug is
     latent, not new: the comment already exists on disk in the template, but no on-disk generated
     form component carries it yet (grep across `frontend/src/app/domains` finds zero hits), meaning
     no boolean-field module had been force-regenerated since the comment was added. **Workaround
     applied here (Solution mode, no `packages/cli/` edit):** the two form components were hand-edited
     to drop the `token` control, matching byte-for-byte what the generator would have emitted: a
     `type: 'secret'` property never reaches `dispatchField` in the first place — `isSecretProperty`
     filters it out earlier, at the property-selection stage
     (`packages/cli/src/generator/domain/property-filters.ts:427` for
     `getFormDetailFieldsProperties`, `:482` for `getFormGroupFieldsProperties`), which is why the
     rendered control, the model field, the default AND the validator are all absent, not just the
     control; the pre-existing `isRevoked` boolean control was left untouched, since the crash
     prevents observing what the (buggy) template would have proposed for it. The fix belongs in
     `boolean-field.eta` — replace the two literal `` ` `` characters in the comment with a
     non-backtick quoting convention (e.g. `'for'`) — but that edit is out of scope here
     (Framework mode, `packages/cli/`).
  5. **newly found during this change's code review**: a relation column is emitted with
     `searchable: true` and `filterable: true` regardless of the SQL type of the target column the
     `displayField` resolves to. Both the search box and the generic column-filter UI default to
     `iLike` (the search box always; the filter UI's default operator is `contains`), and Postgres
     has no `iLike` operator against a non-text column — reproduced end-to-end on
     `access-token.columns.ts`'s `refreshToken.id` column (whose `displayField` resolves to
     `refresh-token.aurora.yaml`'s `id`, a `uuid`, after D5 moved `front.displayField` away from the
     masked `token`): issuing the paginate query the search box builds
     (`where: { refreshToken: { id: { iLike: '%a%' } } }`) against the real database raises
     `error: operator does not exist: uuid ~~* unknown` (Postgres code `42883`, hint "You might need
     to add explicit type casts"). The rule the generator should follow: a relation column whose
     `displayField` resolves to a non-text column must not be emitted `searchable` or
     `iLike`-filterable. **Workaround applied here (Solution mode, no `packages/cli/` edit):**
     `searchable`/`filterable` dropped by hand from that one column in
     `frontend/src/app/domains/admin/apps/o-auth/access-token/access-token.columns.ts:71-83`. This
     hand edit is NOT regen-convergent — the generator still proposes both flags on the next forced
     regen of `o-auth/access-token`, so it will need re-applying via `.origin` reconciliation until
     `harden-generator-emission-contract` fixes the emission rule.

## Business rules affected

- `BR-OAUTH-CREDENTIAL-002` — **mantiene**. An impersonation still issues one access token with the
  `act` claim and no refresh token; only the compile-time type of the write payload changes.
- `BR-OAUTH-CREDENTIAL-003` — **mantiene**. The audit row keeps its exact shape
  (`grantType: 'IMPERSONATION'`, target as `accountId`, actor as `impersonatorAccountId`,
  `refreshTokenId: null`, truncated `ipAddress`/`userAgent`); typing the payload makes that shape
  enforced by the compiler instead of by review.

### Nuevas

- BR-OAUTH-ACCESSTOKEN en `o-auth/access-token` — un token OAuth emitido (access o refresh) no se
  devuelve nunca por una superficie de lectura del API; el valor almacenado solo es legible por el
  propio servidor a través del repositorio.

No contradiction was found between this change and any active rule. `BR-OAUTH-APPLICATION-001`
(masking of `OAuthApplication.secret`) is the precedent this change follows, not a rule it touches.

## Harness rules applicable

Resolved from `blueprint/harness-rules-index.json` `byPath` against the paths this change touches
(`backend/src/@app/o-auth/**`, `backend/src/@api/o-auth/**`,
`frontend/src/app/domains/admin/apps/o-auth/**`, `frontend/src/app/**`). `blueprint/**` and
`backend/src/database/migrations/**` are governed by no active rule.

- `HR-CODEGEN-001` (blocking) — **COMPLY**. Generated files are edited in place and every `.origin`
  is reconciled hunk by hunk; no shadow module, no parallel file, no bulk `origin accept`.
- `HR-MODES-001` (informational) — **COMPLY**. Solution mode: the fix is specific to the two `token`
  properties and one service signature. The three generator defects are recorded above and routed to
  `harden-generator-emission-contract`, not worked around here.
- `HR-BARRELS-003` (informational) — **COMPLY**. No new import is introduced; the existing deep
  import of `@aurora/modules/authentication/domain/ports` in the flow services (documented ts-jest
  ESM exception) is untouched.
- `HR-BARRELS-002` (blocking) — **COMPLY**. No `@bridges` barrel or adapter surface is touched.
- `HR-PERSISTENCE-001` (blocking) — **COMPLY**. No update/upsert delta is computed; the change adds
  no `Obj.diff` call site.
- `HR-FLOWS-001` (blocking) — **COMPLY**. The `o-auth/flows` structure (barrel-and-spread, single
  composite handler) is unchanged; only the `grantType` argument of four existing service calls
  changes.
- `HR-ACL-001` (blocking) — **COMPLY**. The credential payload is typed with the canonical
  `@api/graphql` input type. No `as unknown as`, no local shape-narrowing interface.

`HR-BARRELS-001` is `derogated` (superseded by `HR-BARRELS-003`) and is therefore not declared.

## Impact

**Schemas / persistence**

- `blueprint/o-auth/access-token.aurora.yaml`, `blueprint/o-auth/refresh-token.aurora.yaml`.
- `backend/src/@app/o-auth/{access-token,refresh-token}/infrastructure/drizzle/*.schema.ts` →
  `text` → `varchar(2048)`; one migration under
  `backend/src/database/migrations/drizzle/` (two-stage drizzle-kit workflow).

**Backend**

- `backend/src/@app/o-auth/{access-token,refresh-token}/domain/*.field-schema.ts` →
  `type: 'secret'`, `maxLength: 2048`.
- `backend/src/@api/o-auth/{access-token,refresh-token}/graphql/*.graphql` → `token` output field
  nullable.
- `backend/src/@api/o-auth/credential/graphql/o-auth-credential.graphql` → new `input` type.
- `backend/src/@api/graphql.ts` (regenerated by `pnpm back:graphql:types`).
- `backend/src/@app/o-auth/credential/application/create/o-auth-create-credential.service.ts`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-{password,refresh,authorization-code}.service.ts`
  and `.../impersonate-token/services/o-auth-create-impersonate-token.service.ts` → enum member
  instead of string literal.

**Frontend**

- `frontend/src/app/domains/admin/apps/o-auth/{access-token,refresh-token}/**` → fragments, list
  columns and forms lose the `token` field; `frontend/src/app/aurora.types.ts` regenerated
  (`pnpm front:graphql:types`).
- Two i18n keys (`o-auth.access-token.Token`, `o-auth.refresh-token.Token`) become unused.

**Not affected (verified, see design.md)**

- The refresh grant and the revoke flow keep working: both look the row up through the repository
  (`where: { token: { eq } }`), which neither applies `@Format` nor consults the field-schema.
- The value returned to the client at issuance comes from the JWT signer, never from a database
  read.
- `getRaw` is already excluded on both modules, so no raw read path bypasses the masking.
