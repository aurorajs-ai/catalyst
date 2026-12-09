## Why

Support and administration staff need to reproduce what a specific account actually sees in order
to diagnose a report ("this screen is empty for me"), verify a permission grant, or walk a user
through a flow. Today the only ways to do that are asking for the user's password or granting the
operator the same roles — both unacceptable.

Legacy Aurora shipped an `impersonate` feature (`oAuthCreateImpersonalizeCredentials`), but it was
deliberately NOT migrated to catalyst: the frontend stub was removed as dead code because no backend
counterpart exists (`frontend/src/@aurora/modules/authentication/data-access/authentication.graphql.ts:18-20`).
Legacy's design was also unsafe — it minted a full, indistinguishable token pair (access **and**
refresh) for the target account, carried no marker of who the real actor was, wrote no audit trail,
and allowed an administrator to impersonate another administrator. This change brings the capability
to catalyst in Framework mode with those four gaps closed.

## What Changes

- **New protocol flow `impersonate-token`** in the `o-auth` bounded context
  (`backend/src/@app/o-auth/flows/application/impersonate-token/`), exposed over GraphQL
  (`oAuthCreateImpersonateToken`) and REST (`POST /api/o-auth/impersonate`), both delegating to a
  single composite handler and guarded by `@Auth('oAuth.credential.impersonalize')`. It is NOT a
  new `grant_type` on `POST /api/o-auth/token`: that endpoint authenticates an *application* by
  `client_id` + `client_secret`, whereas impersonation is triggered by a JWT-authenticated
  administrator. It is also not full RFC 8693 token exchange.
- **Actor claim `act` on the issued access token.** The impersonation access JWT carries
  `act: { aci: <real actor account id> }` (RFC 8693-inspired). `IJwtSigner.signAccess` accepts the
  optional claim and an optional TTL override; the three existing grant services are unaffected.
- **The authenticated principal knows it is impersonated.** `LocalProviderAdapter.validate`
  propagates `act` into `AuthenticatedAccount.impersonatedBy`, so guards, handlers and the auditing
  pipeline (`AuditingMeta.account`, fed straight off `request.user`) record the real actor. The
  per-account JWT cache must never store the impersonation-decorated principal.
- **Short-lived, non-renewable token.** The flow issues ONLY an access token (no refresh token, no
  `OAuthRefreshToken` row) with its own TTL (`JWT_IMPERSONATION_TTL_SECONDS`, default 900 s). When
  it expires the frontend cannot renew it and rolls back to the original session automatically.
- **Audit row on every impersonation.** An `OAuthCredential` row is written with
  `grantType: IMPERSONATION`, `accountId` = target, a new `impersonatorAccountId` = real actor,
  `refreshTokenId: null`, plus `ipAddress` and `userAgent`. This is a schema-first change to
  `blueprint/o-auth/credential.aurora.yaml` (new enum option + new nullable FK property) followed by
  regeneration and a Drizzle migration.
- **Anti-escalation vetoes.** The flow rejects: (i) a target account that holds ANY permission in the
  impersonation privilege deny-list — not just `oAuth.credential.impersonalize`, also the write
  surface of IAM role/account/permission management, of OAuth client/application/credential
  management, and the password-reset-capable writes on IAM user management (security review finding
  F2, post-implementation; full list and rationale in `design.md` D5); (ii) a request whose own token
  already carries `act` (no impersonation chains); (iii) impersonating oneself. The deny-list is
  operator-tunable at runtime via the `tools` key-value capability, failing closed to the built-in
  default on any absence or malformation. A strict "target permissions must be a subset of the
  actor's" check remains explicitly OUT of scope, documented as future hardening.
- **New permission seed** `oAuth.credential.impersonalize` in
  `backend/src/@app/o-auth/o-auth.seed.ts` with `roleIds: []` (role assignment stays manual, per
  project convention).
- **Frontend session stacking.** `TokenStore` learns `beginImpersonation()` / `endImpersonation()`
  over a second localStorage slot; `AuthenticationService` gains `impersonate(accountId)` and
  `stopImpersonation()`; a permission-gated "Impersonate" action appears in the IAM account list;
  the admin header shows a badged indicator with one-click rollback; expiry of the impersonation
  token triggers automatic rollback plus a notice. All strings translated in both languages.
- **Framework-mode propagation.** The reference app is edited first; the CLI scaffold mirrors under
  `packages/cli/src/templates/{backend,frontend}/**` are refreshed by re-running the packager
  (`node scripts/packager/publish.mjs`) and never hand-edited. No `.eta` codegen template changes.

## Capabilities

### New Capabilities

- `oauth-account-impersonation`: the backend impersonation flow — its transports, the
  permission gate, the anti-escalation vetoes, the short-lived non-renewable access token, the `act`
  actor claim, and the audit row.
- `frontend-account-impersonation`: the frontend session-stacking contract — starting and ending an
  impersonated session, the permission-gated entry point, the persistent visual indicator, and the
  automatic rollback on expiry.

### Modified Capabilities

- `oauth-token-issuance`: the JWT-claims requirement now admits a fifth claim (`act`) on
  impersonation tokens while keeping normal grant tokens at exactly four; the `OAuthCredential`
  logging requirement now covers the `IMPERSONATION` grant type, the `impersonatorAccountId`
  column, and a null `refreshTokenId`.
- `backend-authentication`: `LocalProviderAdapter.validate` additionally reads the `act` claim and
  exposes it as `AuthenticatedAccount.impersonatedBy`, without polluting the shared per-account
  cache entry.
- `authentication`: `TokenStore` becomes the single source of truth for a *stack* of credentials
  (active session + stashed original session), not just one pair.

## Business rules affected

- `BR-IAM-ACCOUNT-001` — **extiende**. The rule states that `dPermissions` is recomputed on every
  token issuance, enumerating "los tres grant services". Impersonation adds a fourth issuance path
  that also loads the target account with `{ refreshPermissions: true }`, so a stale snapshot can
  never make an impersonated session show permissions the target no longer holds. The sibling rule
  is declared under `Nuevas` in `o-auth/credential`.
- `BR-OAUTH-APPLICATION-001` — **mantiene**. Impersonation never authenticates a client secret (the
  caller is a JWT-authenticated administrator), so the bcrypt/masking contract is untouched.
- `BR-OAUTH-AUTHCODE-001` … `BR-OAUTH-AUTHCODE-005` — **mantiene**. `GET /api/o-auth/authorize` and
  `POST /api/o-auth/token` are not modified; single-use codes, expiry, clientId/redirect_uri binding
  and PKCE S256 are unaffected by a separate endpoint.
- `BR-OAUTH-HUBSESSION-001`, `BR-OAUTH-HUBSESSION-002` — **mantiene**. The `hub_session` cookie and
  RP-initiated logout are untouched; impersonation is a satellite-panel concern and never mints or
  clears a hub session.
- `BR-IAM-USER-001` — **mantiene**. No sensitive `IamUser` field is read or exposed; impersonation
  bypasses credential verification entirely rather than reading a password.

### Nuevas

- BR-OAUTH-CREDENTIAL en `o-auth/credential` — Vetos anti-escalada de la impersonación (objetivo con
  algún permiso de la lista de denegación de privilegios — no solo `oAuth.credential.impersonalize`,
  también la superficie de escritura de roles/cuentas/permisos IAM, de clientes/aplicaciones/
  credenciales o-auth, y el reseteo de contraseña de otro usuario IAM —, token que ya porta `act`,
  auto-impersonación). Ampliado de un único permiso a una lista configurable en runtime vía
  `tools` key-value (hallazgo F2 de la revisión de seguridad, post-implementación); el detalle de la
  lista por defecto y su ampliación vive en `design.md` D5.
- BR-OAUTH-CREDENTIAL en `o-auth/credential` — El token de impersonación es solo access token, de TTL
  corto y no renovable
- BR-OAUTH-CREDENTIAL en `o-auth/credential` — Toda impersonación deja fila de auditoría con
  `grantType: IMPERSONATION` y las dos cuentas (objetivo y actor real)

## Harness rules applicable

- `HR-FLOWS-001` (blocking) — **COMPLY**. `impersonate-token` follows the canonical hand-written
  flow layout: `@app/o-auth/flows/application/impersonate-token/` with one composite handler owning
  the validation and the vetoes, `@api/o-auth/flows/{controllers,resolvers,graphql}/` for the two
  transports, registration by barrel-and-spread into the arrays already spread by
  `@api/o-auth/o-auth.module.ts`. No dedicated `*.module.ts`, no duplicated logic in the transports,
  and the canonical transport-agnostic input lives in `flows/domain/flows.types.ts`.
- `HR-MODULES-001` (blocking) — **COMPLY**. No parallel/shadow module: the flow's providers are
  appended to the existing `OAuthFlowsHandlers` / `OAuthFlowsServices` / `OAuthFlowsApiControllers`
  / `OAuthFlowsApiResolvers` barrels the generated `o-auth.module.ts` already spreads.
- `HR-MODGRAPH-001` (blocking) — **COMPLY**. `authentication.module.ts` stays a leaf: the port
  `IJwtSigner` is extended in place, and every new provider is registered in `OAuthModule`, never in
  `AuthenticationModule`.
- `HR-PORTS-001` (blocking) — **COMPLY**. The `@aurora → app` direction is preserved: `signAccess`
  gains optional parameters on the existing port, and the target account is read through the
  existing `IAccountLoader` port. No o-auth or IAM vocabulary enters `@aurora`.
- `HR-BRIDGES-001` (blocking) — **COMPLY**. No new cross-BC wiring: o-auth reaches IAM only through
  the `ACCOUNT_LOADER` port whose adapter already lives in `@bridges/iam/account/adapters/`.
- `HR-BARRELS-001` (informational) / `HR-BARRELS-002` (blocking) — **COMPLY**. New symbols are
  exported from the flow barrels and consumed through them; the ports keep being imported from
  `@aurora/modules/authentication/domain/ports` (an existing public sub-barrel).
- `HR-CODEGEN-001` (blocking) — **COMPLY**. The `credential.aurora.yaml` change is applied
  schema-first and propagated with `catalyst generate`; the regenerated files are edited in place
  and any `.origin` is reconciled hunk by hunk. No file is avoided because it carries the
  `@aurora-catalyst-generated` header.
- `HR-ACL-001` (blocking) — **COMPLY**. The GraphQL input/output types come from the canonical
  `@api/graphql` codegen output; no `as unknown as` double cast is introduced anywhere.
- `HR-PERSISTENCE-001` (blocking) — **COMPLY**. The change adds only inserts (access token,
  credential row); no update-by-id delta is computed, so `Obj.diff` never enters the picture.
- `HR-MODES-001` (informational) — **COMPLY**. The work runs in Framework mode: the reference app is
  the source of truth and the CLI scaffold mirror is regenerated by the packager, never hand-edited.

## Impact

- **Schema (source of truth)**
  - `blueprint/o-auth/credential.aurora.yaml` — `grantType` gains `IMPERSONATION`;
    new nullable `impersonatorAccountId` FK to `IamAccount`. Requires `pnpm cli:build` before
    `catalyst generate`, then a Drizzle migration (`pnpm db:generate`).
- **Backend**
  - `backend/src/@aurora/modules/authentication/domain/ports/jwt-signer.port.ts`,
    `.../local-provider/jwt-signer.adapter.ts` — optional `act` claim + TTL override.
  - `.../domain/ports/account-loader.port.ts`, `.../local-provider/local-provider.adapter.ts` —
    `AuthenticatedAccount.impersonatedBy` and its cache-safe propagation.
  - `backend/src/@app/o-auth/flows/{domain/flows.types.ts,domain/impersonation-privilege-denylist.ts,application/impersonate-token/**,index.ts}`.
  - `backend/src/@api/o-auth/flows/{controllers,resolvers,graphql,index.ts}`.
  - `backend/src/@app/o-auth/o-auth.seed.ts` — `oAuth.credential.impersonalize` permission and the
    `oAuth.impersonation.privilegeDenylist` key-value seed entry (F2).
  - `backend/src/@api/o-auth/o-auth.seeder.ts` — wired to `TOOLS_KEY_VALUE_SEEDER` (F2), injecting
    the existing `TOOLS_KEY_VALUE_CONFIG` port at read time — no new cross-BC port/adapter/bridge
    file, per the platform-capability read port precedent.
  - `backend/src/@app/o-auth/credential/**` and `backend/src/@api/o-auth/credential/**` —
    regenerated from the YAML.
- **Frontend**
  - `frontend/src/@aurora/modules/authentication/shared/{token-store.service.ts,authentication.service.ts,authentication.ts,adapters/authentication-aurora-adapter.service.ts}`
    and `data-access/authentication.graphql.ts`.
  - `frontend/src/app/domains/admin/apps/iam/account/features/account-list-actions-cell.component.ts`
    (+ its list component wiring).
  - `frontend/src/app/domains/admin/layout/site-header.ts`.
  - `frontend/public/i18n/{iam,navigation}/{en,es}.json`.
- **CLI scaffold (Framework mode)**
  - `packages/cli/src/templates/{backend/packages/o-auth,frontend/packages/iam,frontend/application}/**`
    refreshed by `node scripts/packager/publish.mjs`. The CI job "CLI template drift check" fails the
    PR if the mirror is not regenerated and committed.
- **Security surface** — authentication, token issuance, guards and permission wiring are all
  touched, so `/security-review` runs on the diff before the final verification gate.
