## Context

See `proposal.md` — Why. The constraints that actually shape the approach are these, all verified
against the current code:

1. **`POST /api/o-auth/token` authenticates an application, not a person.** Every branch of
   `OAuthCreateTokenHandler` starts by resolving an `OAuthApplication` from HTTP Basic
   `client_id` + `client_secret` (`o-auth-create-token-password.service.ts:44`). Impersonation is
   triggered by an already-authenticated administrator carrying a Bearer JWT. The two
   authentication models do not compose.
2. **Access tokens are verified statelessly.** `LocalProviderAdapter.validate` checks the RS256
   signature and the issuer, reads `payload.aci`, and loads the account. It never consults the
   `OAuthAccessToken` row, so `isRevoked` has no effect on an access token that is already in a
   client's hands. Only `exp` bounds an access token's life.
3. **The per-account principal is cached.** `validate` caches the loaded `AuthenticatedAccount`
   under `jwt-account:${accountId}` for 5 minutes and returns the cached object on a hit. Anything
   request-specific written onto that object would leak into every other request for the same
   account.
4. **`request.user` IS the auditing actor.** `@Auditing()` builds `AuditingMeta.account` directly
   from `request[accountContainer]` (default `user`), so whatever `validate` returns propagates
   into every audited write with no extra wiring.
5. **The o-auth flows layer already has the shape this feature needs.** `create-token` and
   `revoke-token` are composite handlers registered by barrel-and-spread, with transport-agnostic
   inputs in `flows/domain/flows.types.ts` (`HR-FLOWS-001`).
6. **`OAuthCredential` is an audit aggregate, not a secret store.** Its own module description says
   it exists for "audit trail, brute-force forensics, GDPR access logs, and bulk revocation".
7. **Framework mode.** `packages/cli/src/templates/{backend,frontend}/**` is a *generated mirror* of
   the reference app produced by `scripts/packager/`, guarded by the CI job "CLI template drift
   check". The mirror is never hand-edited.

## Goals / Non-Goals

**Goals:**

- One impersonation entry point whose blast radius is bounded by construction: a short-lived,
  non-renewable credential that is distinguishable from a normal session at every layer.
- Every impersonated request attributable to the real actor, in the token, in `request.user`, and in
  the persisted audit trail.
- A rollback that is instantaneous from the user's point of view and cannot strand the operator in
  a session they can no longer leave.
- Propagation to the CLI scaffold through the packager, so a freshly scaffolded app has the feature.

**Non-Goals:**

- RFC 8693 token exchange (`/token` with `grant_type=urn:ietf:params:oauth:grant-type:token-exchange`,
  `subject_token`/`actor_token`, `issued_token_type`). The `act` claim is borrowed; the protocol is
  not.
- Server-side revocation of an impersonation access token before `exp` (impossible under constraint
  2 without introducing a token-status lookup on every request — a separate architectural change).
- The strict subset check ("the target's effective permissions must be a subset of the actor's").
  Recorded as future hardening; the three vetoes below cover the escalation paths that matter today.
- Impersonation across the hub / authorization-code flow, or from a satellite app.
- Any change to `packages/cli/src/templates/codegen/**` (`.eta` generator templates).

## Decisions

### D1 — A dedicated flow, not a new grant on `/token`

`impersonate-token` becomes the fifth member of `@app/o-auth/flows/application/`, with the canonical
layout mandated by **HR-FLOWS-001**: one composite handler
(`OAuthCreateImpersonateTokenHandler.main(input)`) owning validation and the vetoes, a service
(`OAuthCreateImpersonateTokenService`) owning issuance and persistence, the canonical input in
`flows/domain/flows.types.ts`, and both transports parsing their wire shape and calling
`handler.main(input)` with no logic of their own.

Registration is barrel-and-spread into the four existing arrays (`OAuthFlowsHandlers`,
`OAuthFlowsServices`, `OAuthFlowsApiControllers`, `OAuthFlowsApiResolvers`) that the generated
`@api/o-auth/o-auth.module.ts` already spreads — no dedicated `*.module.ts`, per **HR-MODULES-001**.

*Alternatives considered.* (a) A fourth `grant_type` on `/token`: rejected — constraint 1; it would
also force the endpoint's `unsupported_grant_type` contract and its Basic-auth requirement onto a
Bearer-authenticated caller. (b) An `additionalApis` operation on the `iam/account` aggregate:
rejected — the artifact produced is an OAuth credential, and `oAuth.credential.impersonalize` is an
o-auth permission; putting it in IAM would split the token-issuance surface across two bounded
contexts. (c) A hand-written `create` on the `o-auth/credential` module: rejected — that module
deliberately has no create transport (`excludedFiles` in its YAML); its create service is an internal
audit-write helper.

**Guarded by `@Auth('oAuth.credential.impersonalize')`** on both transports, which composes
`AuthenticationJwtGuard` + `AuthorizationPermissionsGuard` (`@aurora/decorators/auth.decorator.ts`).

### D2 — The `act` claim, and why the port grows two optional parameters

```ts
export interface IJwtSigner {
  signAccess(
    payload: { aci: string; act?: { aci: string } },
    options?: { ttlSeconds?: number },
  ): Promise<SignedToken>;
  signRefresh(): Promise<SignedToken>;
}
```

Both additions are optional, so the three existing grant services compile and behave unchanged and
their tokens keep exactly four claims (`aci`, `iss`, `iat`, `exp`). `JwtSignerAdapter.signAccess`
currently rebuilds the payload literally (`{ aci: payload.aci }`); it will forward `act` only when
present, so `act` is never emitted as `undefined`.

The claim shape mirrors RFC 8693 §4.1 (`act` = "actor", the party acting on behalf of the subject)
using Aurora's own account-id claim name inside it. It is nested rather than flat (`aci_act`) so the
token reads correctly to anyone who knows the RFC, and so a future chain — explicitly forbidden by
V2 below — would have an obvious representation.

`signAccess` stays in `@aurora` and gains no o-auth vocabulary, honoring **HR-PORTS-001**;
`authentication.module.ts` is not touched, honoring **HR-MODGRAPH-001**.

*Alternative considered.* A separate `signImpersonationAccess()` method: rejected — it would
duplicate the whole signing body for two extra fields, and every consumer would need to know which
of two methods to call.

### D3 — `impersonatedBy` on the principal, and the cache-purity rule

`AuthenticatedAccount` gains `impersonatedBy: string | null` (the actor's account id; `null` on a
normal session). `LocalProviderAdapter.validate` reads `payload.act?.aci`, resolves the account
exactly as today, and returns a **shallow copy** carrying the field:

```
account = cache hit ?? loadById(aci)      // unchanged
cache.set(jwt-account:<aci>, account)     // the PLAIN account, never the decorated one
return actorId ? { ...account, impersonatedBy: actorId } : account
```

This is the single most dangerous detail in the change: writing `impersonatedBy` onto the object
before caching it would mark every subsequent request for that account — including the real user's
own session — as impersonated, and the 5-minute TTL would hide it in testing. It is specified as a
requirement with its own scenario, not left as an implementation note.

Because `AuditingMeta.account` is `request.user`, the field reaches every audited write for free
(constraint 4). Only the id is carried: resolving the actor's email would cost a second account load
on every request, and the id is enough to join against `iam_account` after the fact.

### D4 — Short-lived access token, no refresh token, and what "rollback" really means

The flow signs ONE access token with `ttlSeconds` from `JWT_IMPERSONATION_TTL_SECONDS`
(default `900`, read the same way as `JWT_ACCESS_TTL_SECONDS`), persists an `OAuthAccessToken` row,
and persists NO `OAuthRefreshToken`. The GraphQL response therefore returns only
`{ accessToken, tokenType, expiresIn }` — a distinct type from `OAuthTokens`, because that type
declares `refreshToken: String!`.

`clientId` for the access-token row is taken from the **target** account's `clientId`
(`AuthenticatedAccount.clientId`, same value legacy resolved via `OAuthFindClientByIdQuery`); a
target with a null `clientId` is rejected. No application authentication happens — there is no
client secret in play.

Consequence of constraint 2, stated plainly: **ending an impersonation cannot invalidate the token
server-side.** Rollback is a client-side restore of the stashed original credentials; the short TTL
is the actual security bound, which is precisely why D4 exists. Marking the `OAuthAccessToken` row
revoked on rollback was considered — it would tighten the audit window — but it would change nothing
about what the token can do, so it is not worth extending the RFC 7009 revocation contract (which
today revokes refresh tokens and requires Basic client authentication the impersonation session does
not have). The decisive argument is consistency: a *normal* catalyst access token is equally
stateless and equally irrevocable until `exp`, so building a revocation surface for the
shorter-lived impersonation token alone would be hardening that invalidates nothing while implying a
guarantee the rest of the system does not make. If token revocation is ever wanted, it is one
architectural change covering every access token, not a special case bolted onto this flow. See
Risks.

`dPermissions` is refreshed at issuance via `IAccountLoader.loadById(targetId, { refreshPermissions: true })`,
extending **BR-IAM-ACCOUNT-001** to this fourth issuance path: without it an impersonated session
could show permissions the target lost since their last login.

### D5 — Three vetoes, evaluated in the composite handler

| # | Veto | Rejected because |
|---|------|------------------|
| V1 | The target account's `dPermissions.all` contains ANY permission in the impersonation privilege deny-list | Impersonating an account that can mint equivalent or greater privilege turns a single compromised operator account into every operator account — by however many doors lead there, not just the `oAuth.credential.impersonalize` door. |
| V2 | The caller's own principal has `impersonatedBy !== null` | An impersonation chain makes the audit trail ambiguous (which actor is accountable?) and defeats V1 by composition. |
| V3 | The target id equals the caller's own account id | A no-op that would nonetheless mint an `act`-bearing token for oneself and pollute the audit trail. |

All three answer `403 Forbidden` with a distinguishable message; a target that does not exist, is
inactive, or has no `clientId` answers `404`/`400` respectively. V1 is evaluated **after** the
permission refresh of D4, so it reads the fresh snapshot, not a stale one.

**V1 broadened from a single permission to a deny-list (security review finding F2, MEDIUM,
post-implementation).** The original V1 only refused impersonating an account that could ITSELF
impersonate. It said nothing about an account that could mint EQUIVALENT privilege by a different
door: creating a new administrator role, promoting an account, resetting another administrator's
password, or minting a new OAuth client/application/credential from inside the impersonated
session — every one of those is a full account takeover, just not through the impersonation
endpoint itself. `permissionGrantsPrivilege` (`@app/o-auth/flows/domain/impersonation-privilege-denylist.ts`)
implements the check: a denylist entry ending in `.` matches every permission under that module
EXCEPT the read-only `.access`/`.get` pair (verified against the real seeded naming convention in
`iam.seed.ts`/`o-auth.seed.ts` — every module consistently emits those two read verbs alongside
`.create`/`.update`/`.upsert`/`.delete`); any other entry matches only by exact equality. The
default deny-list covers, verified against the real seeded permission names (nothing invented):
`oAuth.credential.impersonalize` (kept verbatim); the full write surface of `iam.role.`,
`iam.account.`, `iam.permission.`; the full write surface of `oAuth.client.`, `oAuth.application.`,
`oAuth.credential.`; and, narrower than the full module, `iam.user.update` / `iam.user.upsert` only
(both can set `IamUser.password` — the password-reset takeover path — while `.create`/`.delete` are
excluded because new-account privilege already requires `iam.account.create`, already denylisted
above, so including them would duplicate coverage without closing a distinct gap).

**Operator-tunable without a redeploy, fail-closed to a non-overridable FLOOR (supersedes the
original "replaces the default" design — see NEW-1 below).** The deny-list is read from the `tools`
BC's key-value capability on every request (`resolveImpersonationPrivilegeDenylist`, injecting the
existing `TOOLS_KEY_VALUE_CONFIG` port — no new port/adapter/bridge file, per the
"platform-capability read port" precedent in `catalyst-cross-bounded-context-ports` SKILL.md: the
Nth adopter injects the SAME globally-registered token). Key `oAuth.impersonation.privilegeDenylist`
(type `ARRAY`), seeded at boot with `value: null` via `TOOLS_KEY_VALUE_SEEDER` (same idempotent
pattern as `BusinessPartnerPortalSeeder`) so it exists for an operator to discover and fill in from
day one. Absence (`null`), a read error, or a malformed value (not an array of strings) all fall
back to `IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR` — NEVER to an empty list, which would silently
disable V1 entirely. An explicitly configured EMPTY array (`[]`) is still honored as a deliberate,
well-formed operator value rather than treated as malformed, but the effective result is now
`FLOOR ∪ []`, i.e. the floor unchanged — see NEW-1.

**NEW-1 (security review, post-F2, HIGH) — the deny-list's own override became a permanent V1 kill
switch.** The original design above let the configured array **replace** the default outright. That
is a self-referential hole: the key it reads back lives in the `tools_key_value` table, the SAME
table guarded by `tools.keyValue.create/update/upsert/delete` — permissions the F2 broadening did
NOT add to the deny-list. Confirmed chain: an actor holding `oAuth.credential.impersonalize`
impersonates a target holding only `tools.keyValue.update` (V1 passes, since that permission was not
denylisted) → from inside that impersonated session, sets
`oAuth.impersonation.privilegeDenylist = []` → the old resolver honored the empty array as a
deliberate override and returned it verbatim → V1 becomes a no-op for **every** subsequent
impersonation, including of peer `oAuth.credential.impersonalize` holders and every IAM admin — with
no redeploy needed to cause it, and none to reverse it either (an operator would have to notice and
manually reset the key). A compile-time security constant had become a runtime-mutable one without
protecting its own mutation path.

Fix, two parts:

1. `tools.keyValue.` (full write surface) was added to `DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST`,
   closing the immediate hole.
2. `resolveImpersonationPrivilegeDenylist` was changed from **replacement** to **union**:
   `IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR ∪ configured`. The floor is, by design, the exact same
   array as the default list — the configured value can only ADD permissions on top of it, never
   remove one the floor requires. An empty array now means "add nothing", not "refuse nothing":
   `FLOOR ∪ [] === FLOOR`. This closes the class of bug, not just the one permission — any future
   privilege-granting permission omitted from a future configured override still falls back to
   whatever the floor already covers, and the floor itself can only be widened by a code change,
   never narrowed by a runtime value.

**RESIDUAL-2 (security review, MEDIUM) — `oAuth.authorizationCode.` closes a separate TTL/audit
escape, not a V1 bypass.** Independently of NEW-1, `oAuth.authorizationCode.` was missing from the
deny-list entirely. Confirmed chain: impersonate a target holding `oAuth.authorizationCode.create` →
insert an authorization-code row bound to an arbitrary admin `accountId` with a chosen
`clientId`/`redirectUri`/`codeChallenge` → exchange it at `POST /api/o-auth/token`, the STANDARD
token endpoint, which issues a full 1-hour access token **plus** a refresh token, carries **no** `act`
claim, and logs the audit row as an ordinary `AUTHORIZATION_CODE` grant. This is strictly worse than
the impersonation flow itself: it evades both the 900s TTL (Requirement below) and the actor-audit
trail V1 exists to protect, while V1's OWN check never runs (the request never touches the
impersonate-token handler at all — it is a completely separate protocol path). Fixed by adding
`oAuth.authorizationCode.` to both the default deny-list and the floor.

**RESIDUAL-3 (security review, retraction, HIGH) — `oAuth.accessToken.` / `oAuth.refreshToken.` were
wrongly excluded; this section previously said the opposite and was wrong.** The retracted claim was:
"JWT validation is stateless and never reads those rows back, so minting a row there grants no
additional access — verified, not assumed." The stateless-validation premise is true, but the
conclusion does not follow, for two independent reasons the reviewer confirmed against the actual
code:

1. **The refresh grant DOES read the row back.**
   `o-auth-create-token-refresh.service.ts` looks up the refresh row BY ITS `token` VALUE
   (attacker-chosen at insert time), loads the linked access row via `refreshRow.accessTokenId`
   (also attacker-chosen), checks only that the access row's `clientId` belongs to the authenticated
   application, and signs a full 1-hour access token PLUS a fresh refresh token — no `act` claim,
   audited as an ordinary `REFRESH_TOKEN` grant. A target holding `oAuth.refreshToken.create` can
   mint that row directly: exactly as exchangeable as `oAuth.authorizationCode.create` already was
   (RESIDUAL-2, above) — stateless bearer validation is simply not on this path, because the row is
   read by an attacker-controlled lookup, not validated as a self-contained bearer token.
2. **The read verb itself is the exposure, because the credential column is unmasked.** `token` is
   `type: 'text'` on both `o-auth-access-token.field-schema.ts` and
   `o-auth-refresh-token.field-schema.ts` — no masking at all. The sharpest chain in the finding
   needs no write permission whatsoever: actor holds `oAuth.credential.impersonalize`; target holds
   only `oAuth.accessToken.get`; V1 previously passed; impersonate (900s); from inside, query
   `oAuthGetAccessTokens` filtered to an unexpired admin token; the response hands back the raw JWT;
   use it directly as Bearer. Stateless validation never consults `isRevoked`, and because the row
   carries no `act` claim, V2 does not even apply to a session opened this way — a full admin session
   outliving the 900s impersonation window on its own 1-hour clock, with no impersonation trail for
   the escalation itself. `oAuth.refreshToken.get` is the same shape one step longer (read the token
   value, replay it at `/token` with app Basic credentials, which read-only `oAuth.application.get`/
   `oAuth.client.get` already supply).

**Fix.** `oAuth.accessToken.` and `oAuth.refreshToken.` were added to
`DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST` and the floor, PAIRED with exact `.get`/`.access` entries
so the read-only carve-out (`READ_ONLY_SUFFIXES`) does NOT apply to either module — unlike every
other denylisted module, where reading a row exposes only metadata, the read verb here exposes a
usable credential. `oAuth.authorizationCode.get`/`.access` were added the same way, for consistency:
`code` is `type: 'text'` too, and a code row is a credential artifact exactly like the other two.
The `it.each` test that previously asserted `permissionGrantsPrivilege('oAuth.authorizationCode.get',
…) === false` encoded the same unsound assumption and has been rewritten to assert `true`, alongside
new tests requiring `oAuth.refreshToken.create`, `oAuth.accessToken.get`, and `oAuth.refreshToken.get`
to be refused, and a regression test that the carve-out still holds for genuinely non-credential
read verbs (`iam.role.get`, `tools.keyValue.get`).

*On `oAuth.authorizationCode.get` specifically*: PKCE (S256) does blunt a stolen code somewhat, since
the verifier is never persisted and is required to redeem it — making this the lowest-severity entry
of the three. That caveat is about how HARD the stolen artifact is to use, not whether it IS one, so
it was covered anyway for consistency with its two siblings rather than left as an unexplained
exception; the reasoning is recorded as a comment at the deny-list definition, not left implicit.

**Follow-up, explicitly OUT OF SCOPE for this fix (recorded here, not implemented):** the reviewer
separately recommends masking the `token`/`code` columns on the read surface and storing refresh
tokens hashed rather than in plaintext — "an audit UI should never hand back a usable credential" is
the more durable fix, of which the deny-list entries above are a compensating control, not a
replacement. That is a change to the o-auth read/storage contract (masking rules, hashing, and every
consumer of the current plaintext read), independent of and larger than this deny-list fix. Track it
as its own change before relying on the deny-list alone as the sole mitigation long-term.

**Maintenance caveat.** The deny-list is a manually curated snapshot of "which permissions grant
privilege," not a structural guarantee — a new module or a differently-named write/read verb (this
repo's convention is `.access`/`.get` for read, `.create`/`.update`/`.upsert`/`.delete` for write,
but nothing enforces that elsewhere) will not automatically appear in or be excluded from the list.
Anyone adding a new privilege-granting permission to `iam`/`o-auth` must add it here too, or rely on
an operator noticing the gap and configuring the key-value override. This is the accepted cost of a
deny-list over the strict subset check below.

**Still deliberately out of scope: the strict subset check** ("the target's effective permissions
must be a subset of the actor's"). `dPermissions.all` is a denormalized snapshot per account, and
comparing two snapshots at issuance would silently break the moment a role changes, producing a veto
nobody can explain. The deny-list is coarser (a fixed, curated set of KNOWN dangerous permissions,
not a full comparison) but stable and legible — the trade-off recorded here rather than re-litigated
per review. The strict subset check remains recorded as future hardening, in its own change with its
own rule.

**Frontend toast requires `message` + `translation` (live bug, fixed post-implementation).** All
seven refusal classes above (`ImpersonationTargetPrivilegedError`, `ImpersonationChainError`,
`ImpersonationSelfError`, `ImpersonationTargetNotFoundError`, `ImpersonationTargetNoClientError`,
`ImpersonationPermissionRefreshFailedError`, `ImpersonationUnavailableError`) originally threw a
body of `{ statusCode, error }` ONLY — the same shape their `/token`-only siblings
(`invalid-client.error.ts`, `invalid-grant.error.ts`, etc.) use. That shape is fine for the
`/token` siblings because the sign-in flow wraps its request context with
`context.skipGlobalErrors`, so those errors never reach the global toast — they render inline
instead. The impersonation mutation is fired from an ordinary UI action (the IAM account list), NOT
the sign-in flow, so it carries no such opt-out: its errors DO reach the global GraphQL error
handler (`aurora-graphql-error.handler.ts` in `frontend/src/@aurora/modules/graphql/`), which calls
`toast.error(error.message)`. `extractGraphqlErrorTranslations` resolves the toast text from
`translation` (via Transloco) and falls back to the structured entry's `.message` — with neither
field present on the thrown body, the toast rendered `undefined`.

**Fix.** Each of the seven classes now ALSO sets `message` (a concise, distinct, English
developer-facing sentence) and `translation` (a `navigation.Impersonation.Errors.*` key, added to
`frontend/public/i18n/navigation/{en,es}.json` in the same change). `statusCode` and `error` are
KEPT unchanged — the NestJS Apollo driver's `createTransformHttpErrorFn` and any programmatic
consumer still rely on them. `ImpersonationTargetNotFoundError`'s message stays worded neutrally,
preserving the not-found/inactive collapse this class exists to enforce (see its own scenario
above): ONE message, ONE translation key, no wording that would let a caller distinguish "unknown
account" from "inactive account".

**The general lesson for future hand-written errors in this flow (or any flow):** whether a thrown
body needs `message`/`translation` is NOT a property of the error class itself — it depends on
whether the TRANSPORT that surfaces it is wrapped with `skipGlobalErrors`. An error reachable only
through a context that opts out of the global toast can stay bare; an error reachable from an
ordinary UI action cannot. Check the caller's context, not just the error's shape, before assuming
the bare `{ statusCode, error }` pattern is safe to copy.

### D6 — Schema-first: two YAML properties, one migration

`blueprint/o-auth/credential.aurora.yaml` is the source of truth, so both changes go there first
(**HR-CODEGEN-001**, schema-first):

- `grantType.enumOptions` gains `IMPERSONATION`, and its description is updated (the current text
  claims `AUTHORIZATION_CODE` is "reserved for future support", which is already stale).
- A new property `impersonatorAccountId`: `type: id`, `nullable: true`, `index: index`,
  `relationship: { type: many-to-one, aggregateName: IamAccount, modulePath: iam/account, key: id,
  field: impersonatorAccount, avoidConstraint: true }` — mirroring the existing `accountId`
  property. Generated index name `o_auth_credential_impersonator_account_id` is 41 characters, well
  under PostgreSQL's 63-char limit, so no `indexName` override is needed.

**Two hand-maintained surfaces the regen never touches (discovered by the spec-conformity gate).**
`o-auth/credential.aurora.yaml`'s `excludedFiles` means `backend/src/@api/o-auth/credential/graphql/o-auth-credential.graphql`
is written once by the generator and hand-maintained forever after — the phase-1 regen correctly
left it alone, but that also means it never picked up `IMPERSONATION` or the two new fields on its
own. Reading an `IMPERSONATION` row through any credential GraphQL query failed with
`Enum "OAuthCredentialGrantTypeEnum" cannot represent value: "IMPERSONATION"` until this file was
hand-edited to mirror the YAML (enum value + `impersonatorAccountId`/`impersonatorAccount` fields,
same shape as `accountId`/`account`) and both `back:graphql:types` and `front:graphql:types` were
re-run. Separately, the CROSS-BC relation itself (`oAuthCredential.impersonatorAccount → iamAccount`)
has NO home in any CLI-generated `<bc>.relations.ts` — those files only declare intra-BC relations —
so it had to be hand-added to `backend/src/@config/drizzle/aurora-drizzle-schema.ts`'s
`crossBcRelations` block (alongside the existing `oAuthCredential.account` entry), with a matching
row added to its table-driven spec. Without it, `relations: { impersonatorAccount: true }` failed
with `Unknown relation "impersonatorAccount" requested on "OAuthCredential"`. Both fixes are scoped
to this change only; neither touches the CLI generator.

*Alternative considered.* Recording the actor only inside the JWT (`act`) persisted in
`OAuthAccessToken.token`: rejected. It is technically sufficient but makes "list every impersonation
performed by account X" a full-table scan that decodes JWTs — the exact forensic query this audit
aggregate exists to serve. A nullable, indexed column costs one migration and makes the query
trivial.

Regeneration: `pnpm cli:build` first (the `catalyst` binary on PATH runs `packages/cli/dist/`, which
is stale until built), then `catalyst generate back module --name=o-auth/credential --force`, then
reconcile any `.origin` hunk by hunk, then `pnpm db:generate`. The regen writes generated files in
place — no shadow module (**HR-MODULES-001**).

**Native-enum legacy divergence (discovered during implementation).** `grantType` is modeled as
`varchar` in `o-auth-drizzle-credential.schema.ts` — it always has been, since the very first
Drizzle baseline (`20260705093120_baseline`) — so `drizzle-kit generate` correctly emits no `ALTER
TYPE` for the new `IMPERSONATION` option; `pnpm db:check` stays green because nothing in the tracked
schema model changed shape. But the actual pre-Drizzle (Sequelize-era) databases, `aurora-catalyst-dev`
included, still carry `grant_type` as a **native Postgres enum type**
(`enum_o_auth_credential_grant_type`, 3 labels: `PASSWORD`, `REFRESH_TOKEN`, `AUTHORIZATION_CODE`) —
one instance of a wider, pre-existing pattern: 10 native enum types exist on this database
(`enum_iam_account_type`, `enum_o_auth_client_grant_type`, `enum_o_auth_credential_grant_type`,
`enum_northwind_shipment_status`, four `enum_sap_integration_*`, `enum_tools_key_value_type`,
`enum_tools_procedure_type`), none referenced by any `migration.sql` — a category of drift the
`drizzle/README.md` "Limitación conocida (baseline en BD nueva)" section already documents for
index names and identity/defaults, just not (yet) for native enum types. Verified empirically:
inserting a credential row with `grantType='IMPERSONATION'` against the real column fails with
`invalid input value for enum enum_o_auth_credential_grant_type: "IMPERSONATION"`.

**Decision (scoped to this change only):** hand-add
`ALTER TYPE "enum_o_auth_credential_grant_type" ADD VALUE IF NOT EXISTS 'IMPERSONATION';` to this
change's own generated migration
(`20260830220002_add-impersonation-credential/migration.sql`). This introduces no snapshot drift —
Drizzle's model never tracked the native type, so `db:generate`'s next diff is unaffected — and it
ships atomically with the rest of this change's schema migration. PG12+ allows `ADD VALUE` inside a
transaction; the new label is unusable until commit, which is irrelevant here since nothing in the
same migration batch reads it. The statement is a no-op wherever the native enum type does not exist
(a hypothetical database built purely from the Drizzle migration history, where `grant_type` really
is `varchar`), because `ADD VALUE IF NOT EXISTS` only fires against an existing type name — on such a
database `ALTER TYPE` would instead fail with "type does not exist" if the type were absent entirely,
but that database already cannot run the baseline migration at all (same pre-existing limitation), so
this is not a new failure mode.

**Deferred, explicitly out of this capability's lane:** normalizing all 10 legacy native enum types to
match their Drizzle `varchar` model (e.g., `ALTER TABLE ... ALTER COLUMN ... TYPE varchar`, then `DROP
TYPE`) is its own dedicated change with its own migration and its own review of every consumer. This
change touches only `enum_o_auth_credential_grant_type`, and only by adding a value — never a rename,
drop, or type change.

### D7 — Permission seed and its deterministic id

`oAuth.credential.impersonalize` is appended inside the existing `/* #region oAuth.credential */`
block with `roleIds: []`. Its id must be the value the generator would produce for that name —
`uuidv5(name, '3eb6ecd7-2f06-4d41-934c-3f813c96982a')` — which is
`8a127674-76da-5936-bfbd-b4b98df43a6a` (verified: the same formula reproduces the committed id of
`oAuth.credential.access`).

The regen will not duplicate or remove it: `CodeWriter.addSeedPermissions` short-circuits as soon as
any `'oAuth.credential.` literal exists in the file, so a hand-kept block is left alone.

### D8 — Frontend: a credential *stack* in `TokenStore`, truth from the token

`TokenStore` today owns exactly one credential pair under the `credentials` localStorage key. It
gains a second slot, `originCredentials`, and two operations:

- `beginImpersonation(next)` — stash the current credentials into `originCredentials`, then
  `setCredentials(next)`. Refuses if a stash already exists (mirrors veto V2 client-side).
- `endImpersonation()` — restore `originCredentials` into `credentials`, clear the stash. Idempotent
  and safe when no stash exists.

`TokenStore` keeps its zero-transport footprint (the property that lets the Apollo factory inject it
without a cycle), so it performs no GraphQL work — `AuthenticationService.impersonate(accountId)`
runs the mutation and then calls `beginImpersonation`.

**`isImpersonating` derives from the active access token's `act` claim, not from the stash.** The
token is the authority — the stash is UX state that can be stale (another tab, a manual localStorage
edit). The frontend already decodes JWTs (`isTokenExpired` in `shared/authentication.ts`), so the
same helper file gains a claim reader.

**Automatic rollback on expiry.** The impersonation token has no refresh token, so the existing
Apollo `errorLink` path — access-expiry 401 → `tryRefresh()` → `handleUnauthorized()` → sign-out —
would log the operator out of their *own* session too. The error handler must therefore take a
dedicated branch first: when the failed operation was made under impersonation, `endImpersonation()`
+ notify + navigate, instead of signing out. This is the one place where the impersonation feature
reaches into shared auth plumbing, and it is specified with its own scenario.

That branch is chosen from a fact `headersLink` STAMPS on each operation's context at send time (a
boolean "this request went out under impersonation"), never from reading `isImpersonating()` inside
the error callback. Reading it live is unsound with more than one operation in flight: the rollback
is synchronous (no network — D4), so the first failure restores the operator before the second
callback runs, and the second operation then reads `isImpersonating() === false`, takes the normal
refresh path, rotates the OPERATOR's tokens and re-sends a request the user authored inside the
target's session under the operator's identity — no `act` claim, no impersonation audit trail. A
per-operation fact cannot be invalidated by another operation's rollback. Consequences: an
impersonated operation is never re-forwarded (it terminates and surfaces its error), the mirror case
is guarded too (an operator-issued operation is not re-sent once an impersonation became active),
and coalescing needs no latch variable — `handleImpersonationExpiry()` returns early when the
session is no longer impersonated, which is both timing-independent and self-resetting.

**Navigation after swap and after rollback.** Both swap and rollback change who the session is, so
the account-scoped state (`CurrentAccountService.permissions`, the sidebar, any resolver data) must
be re-materialized. `AuthenticatedInitializerRunner` only fires on a `false → true` edge of
`TokenStore.authenticated()`, which a straight credential swap does not produce. A clear-then-set
sequence does not produce it either — verified during implementation: Angular's signal-effect
scheduler coalesces same-tick writes, so two synchronous `_credentials.set()` calls (null, then
value) are observed by the effect as one final state and the transient `false` is never seen.
`impersonate()`/`stopImpersonation()` therefore call `CurrentAccountService.load()` directly
(already co-located in `authentication/shared/`) and navigate to `/` — no
`window.location.reload()`, which appears nowhere in `frontend/src` today.

The rollback `check()` performs when IT detects the expiry reloads the account the same way but
deliberately does NOT navigate: `check()` runs while a route guard is resolving a navigation, so
redirecting there would cancel the very navigation the guard is about to allow. `stopImpersonation()`
also reports whether it actually unwound (`false` when no stash remained), so a caller never
announces a rollback that did not happen — the header, with a live impersonation credential and
nothing behind it, signs out instead.

**Entry point and indicator.** The "Impersonate" item is added to the existing dropdown in
`account-list-actions-cell.component.ts` (a generated file, edited in place per **HR-CODEGEN-001**),
gated by `computed(() => account.hasPermission('oAuth.credential.impersonalize'))` — the same
signal/`computed` pattern used in `queue-list.component.ts` and
`supplier-document-list-actions-cell.component.ts`, since no structural directive exists. The
indicator is a badged ghost icon-button in the right-side cluster of `site-header.ts`, following the
`hlmBtn variant="ghost" size="icon-sm"` + `provideIcons({...})` pattern already there. Strings live
in `public/i18n/iam/{en,es}.json` (the action) and `public/i18n/navigation/{en,es}.json` (the
indicator), matching each component's transloco scope.

### D9 — Framework-mode propagation is a packager run, not an edit

The reference app (`backend/`, `frontend/`) is edited; then `node scripts/packager/publish.mjs`
regenerates the whole mirror. Verified propagation for this change:

| Edited path | Lands in |
|---|---|
| `backend/src/@app/o-auth/**`, `backend/src/@api/o-auth/**` | `packages/cli/src/templates/backend/packages/o-auth/**` |
| `frontend/src/app/domains/admin/apps/iam/**`, `frontend/public/i18n/iam/**` | `packages/cli/src/templates/frontend/packages/iam/**` |
| `frontend/src/@aurora/**`, `frontend/src/app/domains/admin/layout/**`, `frontend/public/i18n/navigation/**` | `packages/cli/src/templates/frontend/application/**` |
| `backend/src/@aurora/**`, `backend/src/database/migrations/**` | `packages/cli/src/templates/backend/application/**` |

`blueprint/**.aurora.yaml` is **not** packaged — the scaffold ships the generated `.ts`, not the schema.
The CI job "CLI template drift check" (`.github/workflows/cli-template-drift-check.yml`) re-runs the
packager on every PR touching `backend/**` or `frontend/**` and fails if the committed mirror differs,
so the regenerated mirror must be committed in the same PR.

### D10 — Test strategy and runner

TDD is active for every hand-written unit below: the failing test is written first, run, seen to
fail, and only then implemented.

| Surface | Runner | Notes |
|---|---|---|
| Backend handler, service, adapters, port wiring | `pnpm --filter aurora-back test` (Jest) | Scope each run to the file under test, e.g. `pnpm --filter aurora-back test -- impersonate` |
| Backend e2e (guard + transports) | `pnpm --filter aurora-back test:e2e` | Lives in `backend/test/acceptance/o-auth/` |
| Frontend services, store, components | `pnpm --filter aurora-front test` (Vitest via `ng test`) | Co-located `*.spec.ts`, matching the existing convention in `@aurora/modules/authentication/` |
| Packager mirror | `node scripts/packager/publish.mjs` + `git status --porcelain` | Same check CI runs |

Two known constraints shape *what* is tested where:

- **Jest cannot load `@Auth`-decorated transports.** The `@aurora/modules` barrel pulls the
  `jwks-rsa`/`jose` ESM chain that ts-jest cannot parse — which is why the existing grant services
  deep-import `@aurora/modules/authentication/domain/ports`. Unit tests therefore target the
  composite handler and the service directly; the guard/permission behavior of the two transports is
  covered by e2e (`supertest`) plus review, not by a unit test that would need to instantiate the
  decorated class.
- **Generated files are not unit-tested.** Everything regenerated from `credential.aurora.yaml`
  (field schema, drizzle schema, repository, generated DTOs) is excluded from TDD: it is codegen
  output, and testing it would mean testing the generator from the wrong repository layer.

Every new test must fail if its logic is broken — a veto test that passes with the veto deleted is a
defect, not a test.

## Risks / Trade-offs

- **An impersonation token cannot be recalled before `exp`.** → The default TTL is 900 s (15 min),
  configurable down per deployment; there is no refresh token, so the window cannot be extended; and
  every issuance is recorded with both account ids for after-the-fact review. Making it revocable
  would require a per-request token-status lookup, i.e. abandoning stateless JWT verification — a
  separate architectural decision, not a rider on this change.
- **Cache poisoning of the shared principal.** → Specified as a requirement (D3) with a dedicated
  scenario, and covered by a unit test that asserts the object handed to `cacheManager.set` has no
  `impersonatedBy`.
- **A second FK from `o_auth_credential` to `iam_account`.** Two relations to the same target
  aggregate could confuse the generated Drizzle relations map. → `avoidConstraint: true` and
  `nullable: true` keep the migration additive and non-breaking for existing rows; the regen output
  is compiled (`pnpm --filter aurora-back build`) and the migration applied against a scratch
  database before the PR.
- **Regenerating `o-auth/credential` touches files across the whole BC.** A `--force` regen of one
  module has previously rewritten sibling files of the same bounded context. → Regenerate on a
  branch, review `git diff` for the whole BC (not just the module), and reconcile `.origin` files
  one file at a time (`catalyst origin diff <path>`), never a subtree accept.
- **The Apollo error-handling change is shared plumbing.** A mistake there logs every user out on the
  next expired token. → The impersonation branch is added ahead of the existing path, is gated on
  `isImpersonating` reading the token claim, and both branches get a scenario and a test.
- **Operators may treat impersonation as routine.** → The indicator is always visible while
  impersonating, the session dies in minutes, and `roleIds: []` means the permission must be granted
  deliberately to a role.
- **V1's deny-list is a curated snapshot, not a structural guarantee (D5).** A new privilege-granting
  permission added to `iam`/`o-auth` later is not automatically covered. → Documented as a maintenance
  caveat in D5; the deny-list is operator-tunable at runtime via the `tools` key-value store as the
  interim mitigation, without needing a redeploy to close a gap once noticed.
- **Follow-up (security review, out of scope for RESIDUAL-3) — `token`/`code` are stored and read
  back in plaintext.** The deny-list fix (D5) is a compensating control at the impersonation-veto
  layer only; it does nothing for the same columns read outside an impersonated session by an
  account that legitimately holds `oAuth.accessToken.get`/`oAuth.refreshToken.get`/
  `oAuth.authorizationCode.get` for its own operational reasons — that account can still exfiltrate
  a usable credential today, impersonation or not. The more durable fix the reviewer recommends is
  masking `token`/`code` on the read surface and storing refresh tokens hashed rather than in
  plaintext ("an audit UI should never hand back a usable credential"). Deliberately NOT implemented
  here: it changes the o-auth read/storage contract itself (masking rules, hashing, every consumer of
  the current plaintext read), which is a separate change with its own review, not a rider on the
  impersonation deny-list.

### D11 — Mode limitation: impersonation only issues tokens in `local-provider` mode (C3 fix, judgment day round 1)

The impersonate-token transports (`OAuthCreateImpersonateTokenController` /
`OAuthCreateImpersonateTokenResolver`) are registered UNCONDITIONALLY, the same way the three
existing grant flows are (D1) — there is no per-mode wiring anywhere in `@api/o-auth/flows/index.ts`.
`IJwtSigner.signAccess`, however, only works when `OAUTH_STRATEGY=local-provider`: in `aurora-hub`
or `none` mode `JwtSignerAdapter` never constructs a `JwtService` (constraint: local RSA key
material is local-provider-only), and `signAccess`/`signRefresh`/`signHubSession` all throw a raw
`Error` if invoked.

Before this fix, that raw `Error` reached the handler uncaught and NestJS's default exception
filter turned it into an unhandled HTTP 500 — indistinguishable from a genuine bug. The service now
catches any `signAccess` rejection and throws `ImpersonationUnavailableError` (503,
`error: 'impersonation_unavailable'`), the same status class `ImpersonationPermissionRefreshFailedError`
already uses for its own infrastructural refusal.

**Gating transport registration on `OAUTH_STRATEGY`** (so the endpoint does not exist at all outside
local-provider mode) was considered and rejected as out of scope for this fix: it is a bigger,
separate architectural change to how `@api/o-auth/flows/index.ts` composes its arrays, not a
one-flow concern. Refusing cleanly at the flow — the same pattern V1/V2/V3 and the target checks
already use — is the minimal correct fix: an operator running `aurora-hub` or `none` mode gets a
typed, documented 503 instead of a crash, and the capability remains reachable the moment the
deployment switches to `local-provider`.

## Migration Plan

Additive and backwards compatible; no data migration and no breaking API change.

1. Schema + regen + `pnpm db:generate` — one Drizzle migration adding the `IMPERSONATION` enum value
   and the nullable `impersonatorAccountId` column. Existing rows are untouched.
2. Backend port/adapter/flow/seed. `oAuth.credential.impersonalize` is seeded with `roleIds: []`, so
   after deploy **nobody** can impersonate until an administrator assigns the permission to a role
   in the IAM panel — the feature is off by default.
3. Frontend. Absent the permission, the menu item does not render and the header indicator never
   appears; the change is invisible to existing users.
4. Packager mirror regenerated and committed in the same PR.

**Rollback:** revert the PR. The added enum value and nullable column may stay in the database
harmlessly (nothing writes them once the flow is gone); if a clean revert is required, a
`DROP COLUMN` migration is enough, since no row will reference it while the feature is off.
