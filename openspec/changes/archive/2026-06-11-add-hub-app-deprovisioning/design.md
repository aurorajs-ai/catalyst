## Context

H1 (`add-hub-oauth-provisioning`, archived 2026-06-10) made `HubApp` registration atomically
PROVISION an `OAuthApplication` + `OAuthClient` (`AUTHORIZATION_CODE`) + pivot through a cross-BC
write port (`IOAuthApplicationProvisioner`), all in one Sequelize transaction originating in
`HubCreateAppHandler`. This change is the MIRROR: `HubApp` deletion must atomically DEPROVISION that
identity.

Current state, verified on disk:

- `HubDeleteAppByIdHandler` (`backend/src/@app/hub/app/application/delete/hub-delete-app-by-id.handler.ts`)
  is the CLI-generated delete handler. Today it finds the app, calls `HubDeleteAppByIdService`, and
  returns the app. No transaction, no OAuth teardown.
- `HubDeleteAppByIdService` calls `repository.findById` then `repository.deleteById(id, {
  deleteOptions: handlerMeta?.repositoryOptions })`.
- The cross-BC write port `IOAuthApplicationProvisioner` and its adapter
  `OAuthApplicationProvisionerAdapter` already exist (H1) and are registered + exported in
  `OAuthModule` (`@api/o-auth/o-auth.module.ts`) under the zero-leak variant. The adapter already
  injects `OAuthCreateApplicationHandler`, `OAuthCreateClientHandler`,
  `OAuthCreateApplicationClientService`.
- The token chain (verified in models): `o_auth_refresh_token.access_token_id` →
  `o_auth_access_token.client_id` → `o_auth_client` → (pivot `o_auth_application_client`) →
  `o_auth_application`. All FKs are `constraints: false` (the `avoidConstraint` decoupling).
- `HubApp.applicationId` is `NOT NULL`, unique index, `@BelongsTo(..., { constraints: false })` — a
  navigable link with no physical FK.
- The existing e2e harness `backend/test/hub-app-provisioning.e2e-spec.ts` bootstraps `AppModule`,
  pulls `HubCreateAppHandler` from DI (sidestepping the Jest+@Auth ESM limitation), and asserts via
  raw SQL. This is the pattern the deprovisioning e2e mirrors.

### Pre-task reality check (IMPORTANT — corrects the briefing's "paranoid" assumption)

The briefing said "HubApp soft delete (its model is paranoid — verify)". **Verified: the models are
NOT Sequelize-`paranoid` at runtime.** Evidence:

- `HubAppModel` and every `o-auth` model declare `@Table({ ..., timestamps: false })` and a
  `deletedAt`/`deleted_at` column, but NONE set `paranoid: true`.
- The global Sequelize `define` block (`@aurorajs.dev/core-back` `sequelize-config.module.js:37`) sets
  only `underscored` + `freezeTableName` — NOT `paranoid`.
- `SequelizeCatalystRepository.deleteById` does `model.destroy(deleteOptions)`; `delete` (bulk) does
  `this.repository.destroy({ ...where, ...deleteOptions })`. On a non-paranoid model, `destroy()` is a
  HARD delete. So **deleting a `HubApp` today is already a physical delete**; the "soft delete"
  described in `app.aurora.yaml` (`deletedAt` field) and `CONTEXT.md` line 235 is documented intent,
  not enforced behavior — a drift.

Consequence: the "asymmetry" (HubApp soft / OAuth hard) is reframed as an explicit DECISION (D1) that
states what we actually do, rather than assuming a paranoid baseline that does not exist. This change
does NOT silently flip `HubApp` to paranoid; doing so would be a separate decision out of scope.

## Goals / Non-Goals

**Goals:**

- Make `HubApp` deletion atomically deprovision its OAuth identity: hard delete of `OAuthApplication`
  + `OAuthClient`(s) + pivot + revocation (hard delete) of the application's refresh tokens, in ONE
  Sequelize transaction with the `HubApp` delete.
- Add `deprovision(applicationId, options)` to the existing `IOAuthApplicationProvisioner` port and
  implement it in the existing adapter, mirroring `provision()`.
- Thread the transaction through the port exactly like H1 (`repositoryOptions.transaction`).
- Leave access tokens to expire naturally (purged later by `TokenRetentionService`).
- Free the unique `OAuthApplication.code` for re-registration (consequence of the hard delete).
- Document the dangling-`applicationId` side effect on archived HubApps.
- Establish the symmetric single-owner invariant (deprovision via HUB delete only).

**Non-Goals:**

- No change to `HubApp`'s own delete mechanism (do NOT introduce `paranoid: true`; keep whatever the
  generated repository does today). The asymmetry is described, not re-engineered.
- No synchronous access-token revocation (short-lived; `TokenRetentionService` handles them).
- No new bulk-delete services in `@app/o-auth`, no YAML un-exclusion + regeneration (least-invasive
  per Solution mode — see D3).
- No saga / compensation / pending-deprovision state — strictly all-or-nothing via the DB transaction.
- No new module, no shadow module, no new protocol-flow transport.
- No secret-rotation or re-credential flow.

## Decisions

### D1 — Delete asymmetry: HubApp keeps its delete semantics; OAuth credentials hard-deleted

`HubApp` is deleted via its existing generated path (which, per the reality check, is a physical
delete today; the `deletedAt` column exists as documented intent). The OAuth credentials are
EXPLICITLY hard-deleted (`force: true`) so the unique `code` is freed and no orphaned identity
remains. The asymmetry is deliberate: the HUB catalog row is operator-facing history; OAuth
credentials are security-sensitive and must vanish.

References affected rules: this realizes the new "asimetría de borrado" rule (Nuevas in proposal) and
extends BR-HUB-APP-002 (derogated → new two-directional ownership rule).

**Documented side effect:** a `HubApp` row that survives (soft-deleted, if/when the model is paranoid)
carries an `applicationId` pointing to a hard-deleted `OAuthApplication`. `avoidConstraint: true`
means no FK error on the delete; reads that `include: [{ association: 'application' }]` return `null`
for such historical rows. Accepted.

**Alternative considered:** soft-delete the OAuth credentials too (symmetry). Rejected — it keeps the
unique `code` occupied forever (no re-registration) and leaves renewable refresh tokens alive, which
defeats the security purpose of deprovisioning.

### D2 — `deprovision()` on the EXISTING cross-BC write port (HR-BRIDGES-001 / HR-PORTS-001 COMPLY)

Add one method to `IOAuthApplicationProvisioner`:

```ts
deprovision(applicationId: string, options: RepositoryOptions): Promise<void>;
```

`applicationId` is the only input the HUB owns (it reads it off the `HubApp` before delete). `options`
threads the transaction (D4). No result is needed (the HUB does not surface anything from teardown).
The HUB `delete` handler injects only the `OAUTH_APPLICATION_PROVISIONER` token — it never imports
anything from `@app/o-auth`. This honors **HR-BRIDGES-001** (cross-BC code only in `@bridges/`) and
keeps the dependency inverted via the token.

The adapter (`OAuthApplicationProvisionerAdapter`, o-auth territory, already exported zero-leak from
`OAuthModule`) implements it. No bridge/module wiring changes — the adapter is already registered.

**Alternative considered:** a separate `IOAuthApplicationDeprovisioner` port. Rejected — provisioning
and deprovisioning are the two faces of the same supplier-owned capability (the HUB writing/erasing an
OAuth identity it has no vocabulary for). One write port with `provision` + `deprovision` keeps the
single-owner story cohesive and avoids a parallel token/bridge for no benefit.

### D3 — Hard-delete mechanism: `repository.repository.destroy({ where, force: true, transaction })`

**The force-delete question, resolved.** The catalyst repository's `deleteById`/`delete` forward
`deleteOptions` straight into Sequelize's `destroy`. They do NOT expose a typed `force` flag in their
signature, but `deleteOptions` is a `LiteralObject` spread into `destroy` — so `force` and
`transaction` both pass through. More directly: every catalyst repository exposes its raw Sequelize
model as `.repository`, and the codebase ALREADY hard-deletes tokens this exact way in
`TokenRetentionService` (`backend/src/@app/o-auth/shared/services/token-retention.service.ts:96-110`):

```ts
await this.refreshTokenRepo.repository.destroy({
  where: { expiresAt: { [Op.lt]: cutoff } },
  force: true,
  transaction,
});
```

The adapter mirrors this proven pattern. **Which delete primitive per entity** (delete-services
inventory, verified):

| Entity | Available delete service | Decision |
| --- | --- | --- |
| `OAuthApplication` | `OAuthDeleteApplicationByIdService` (by-id only) | Use repository `destroy` with `force` to guarantee hard delete + threaded transaction (the service does not expose `force`/criteria cleanly). |
| `OAuthClient` | `OAuthDeleteClientByIdService` (by-id only) | Repository `destroy({ where: { id: { [Op.in]: clientIds } }, force, transaction })`. No bulk service exists. |
| `OAuthApplicationClient` (pivot) | by-id AND bulk `OAuthDeleteApplicationsClientsService` (takes `queryStatement.where`) | A bulk service EXISTS — but it does not pass `force`; use repository `destroy({ where: { applicationId }, force, transaction })` for consistency and to ensure physical delete. |
| `OAuthRefreshToken` | `OAuthDeleteRefreshTokenByIdService` (by-id only) | Repository `destroy({ where: { accessTokenId: { [Op.in]: accessTokenIds } }, force, transaction })`. NO bulk service exists. |
| `OAuthAccessToken` | by-id only | NOT deleted (left to expire — D5). |

**Why repository-level `destroy` instead of un-excluding bulk delete ops + regenerating (Solution
mode, HR-MODES-001 / HR-CODEGEN-001 COMPLY):** adding bulk delete services to the o-auth YAML and
regenerating would touch four modules' generated surface and their lockfiles for a single internal
teardown. The repository `destroy` with `force` is the codebase's established hard-delete primitive
(TokenRetentionService precedent) and keeps the change inside the adapter. The adapter is the ONLY
legitimate place that knows the o-auth internals (zero-leak), so reaching for `.repository.destroy`
there is consistent with the pattern, not a leak. If a future change needs these as first-class
services, that is a Framework-mode decision.

The adapter therefore additionally injects the four o-auth repositories it needs
(`OAuthSequelizeApplicationRepository`, `OAuthSequelizeClientRepository`,
`OAuthSequelizeApplicationClientRepository`, `OAuthSequelizeRefreshTokenRepository`). These are
already provided in `OAuthModule` (`...OAuthRepositories`); the adapter lives in o-auth territory so
intra-BC DI applies — no new export needed.

### D4 — Deletion criteria and ordering (the cascade)

`deprovision(applicationId, options)` executes, all on `options.transaction`:

```
1. clientIds      = pivot.get({ where: { applicationId } }).map(p => p.clientId)   // resolve clients
2. if clientIds.length:
     accessTokenIds = accessTokenRepo.get({ where: { clientId: { [Op.in]: clientIds } } }).map(a => a.id)
     if accessTokenIds.length:
       refreshTokenRepo.repository.destroy({ where: { accessTokenId: { [Op.in]: accessTokenIds } }, force, transaction })   // REVOKE refresh
3. applicationClientRepo.repository.destroy({ where: { applicationId }, force, transaction })   // pivot
4. if clientIds.length:
     clientRepo.repository.destroy({ where: { id: { [Op.in]: clientIds } }, force, transaction })   // client(s)
5. applicationRepo.repository.destroy({ where: { id: applicationId }, force, transaction })   // application
```

Ordering: tokens → pivot → clients → application. Because all FKs are `avoidConstraint` (no DB-level
constraints), strict ordering is not enforced by the DB, but we still delete leaf-to-root for clarity
and to keep the criteria resolvable (we read clients/access-tokens BEFORE deleting them). Access
tokens are intentionally NOT deleted (D5).

**Edge cases (must be covered by the spec/tests):** an application with no clients (pivot empty) — the
token/client steps no-op, only the application is deleted; an application whose clients have no access
tokens — the refresh-token step no-ops. The whole thing runs even if the satellite never logged in.

### D5 — Refresh tokens revoked; access tokens left to expire (mirror of H1's transaction discipline)

Refresh tokens are the renewal vector: a surviving refresh token lets a deleted app mint new access
tokens indefinitely. They MUST die in the transaction. Access tokens are short-lived (default 7-day
retention but typically minutes of validity) and are purged by the existing daily
`TokenRetentionService` cron; deleting them synchronously widens the destructive surface for no
security gain (an access token whose client is gone cannot be refreshed and expires on its own). This
is the same correctness-over-throughput reasoning H1's D3 used for choosing a real transaction.

References: this realizes the "deprovisión OAuth atómica" Nuevas rule and is orthogonal to the
existing `oauth-token-revocation` per-token paths (BR consulted, no conflict).

### D6 — Transaction originates in the HUB delete handler (HR-CODEGEN-001 / HR-FLOWS-001 COMPLY)

Exactly like H1's create handler, the transaction ORIGINATES in `HubDeleteAppByIdHandler` and TRAVELS
THROUGH THE PORT:

1. Handler injects `Sequelize` and the `OAUTH_APPLICATION_PROVISIONER` token (mirror of create).
2. Read the `HubApp` first (capture `applicationId`); if not found, throw `NotFoundException` BEFORE
   opening the transaction.
3. `sequelize.transaction(async (t) => { ... })`:
   a. `provisioner.deprovision(app.applicationId, { ...repoOptions, transaction: t })`.
   b. `deleteByIdService.main(id, constraint, { ...meta, repositoryOptions: { ...meta.repositoryOptions, transaction: t } })`.
4. Any throw → full rollback (no partial teardown).
5. Return the app (the handler already returns the found app; `@Format`/`@EmitEvent` unchanged).

The generated `hub-delete-app-by-id.handler.ts` (+ service) IS the convergence point and IS editable
(HR-CODEGEN-001: edit generated in place, mark the hand-written block, `.origin` reconciles — same as
H1's create handler). No new YAML field, no regeneration. No new transport (HR-FLOWS-001 COMPLY): we
ride the existing generated `delete` operation. **Decision: order deprovision before the HubApp
delete** so that if deprovision fails the HubApp delete never ran; either order rolls back identically
under the transaction, but deprovision-first keeps the "OAuth identity gone ⇒ HubApp gone" causal read
and avoids a read-after-delete of `applicationId`.

### D7 — Test strategy & runner

Runner: **`pnpm --filter aurora-back test`** (backend `package.json` name is `aurora-back`, `test`
script is `jest`). Frontend copy change uses the frontend workspace runner. **TDD is mandatory** for
all hand-written logic (red → green → refactor), scoped per file (`--filter`/path), never the whole
suite.

Hand-written logic to cover (test-first), per `catalyst-backend-testing`:

- **Adapter `deprovision()`** (`o-auth-application-provisioner.adapter.spec.ts`): mock the four
  repositories (object literals with `get` + `repository.destroy`); assert (a) it resolves clients via
  the pivot, resolves access tokens, and hard-deletes refresh tokens with `force: true` and the SAME
  `transaction` from `options`; (b) deletes pivot → client(s) → application, all with `force` +
  threaded transaction; (c) does NOT delete access tokens; (d) no-ops gracefully when there are no
  clients / no access tokens. Each test must FAIL if the corresponding delete is removed (no
  tautological assertions).
- **Handler `HubDeleteAppByIdHandler`** (`hub-delete-app-by-id.handler.spec.ts`): mock
  `Sequelize.transaction` to run the callback and capture commit/rollback; mock the port via its
  token; assert (a) success calls `deprovision` then the delete service in one transaction; (b) a
  `deprovision` throw rolls back (delete service NOT called / transaction rejected); (c) `NotFound`
  before opening the transaction when the app is missing. **Test the HANDLER directly, NOT the
  @Auth-decorated resolver/controller** (Jest+@Auth ESM limitation, project memory) — cover the
  transport by code-review + e2e.
- **e2e** (`backend/test/hub-app-deprovisioning.e2e-spec.ts`, real DB, mirroring the provisioning
  e2e): provision a HubApp (reuse `HubCreateAppHandler`), issue a refresh+access token for its client
  via seed/raw SQL, then call `HubDeleteAppByIdHandler.main()` and assert: HubApp gone (or
  soft-deleted per current behavior), `OAuthApplication`/clients/pivot rows physically gone, refresh
  tokens gone, ACCESS tokens still present, and the freed `code` can be re-registered. Plus a rollback
  case: force a mid-teardown failure and assert NOTHING was deleted.

Decorator-fires-in-TestingModule gotcha: `@EmitEvent('hub.app.deleted')` + `@Format` on
`HubDeleteAppByIdHandler.main` run inside `TestingModule`; provide `EventEmitter2` as a mock.

## Risks / Trade-offs

- **Destructive cross-BC hard delete on the auth surface.** A bug could delete the wrong tokens/clients
  or fail to scope by `applicationId`. → Mitigation: the criteria are scoped strictly by
  `applicationId` (pivot) → `clientId` (access tokens) → `accessTokenId` (refresh tokens); adapter
  unit tests assert the exact `where` clauses and that two apps' credentials never cross-contaminate;
  e2e proves only the target app's rows vanish. A **security-review** gate runs before code-review.
- **`force`/transaction threading via `.repository.destroy` bypasses the service layer.** → Accepted:
  it is the codebase's established hard-delete primitive (TokenRetentionService) and lives in the
  zero-leak adapter, the only legitimate o-auth-internals consumer. Documented in D3.
- **Reading clients/access-tokens inside the transaction sees uncommitted state correctly, but a read
  AFTER deletes within the same TX must not re-find deleted rows.** → Mitigation: resolve all id lists
  (clients, access tokens) BEFORE issuing any delete, so the cascade does not depend on
  read-after-delete visibility within the transaction.
- **Dangling `applicationId` on archived HubApps.** → Accepted and documented (D1); `avoidConstraint`
  prevents FK errors; reads return `null` association.
- **HubApp delete is physically hard today (not paranoid).** → The change does not depend on or alter
  this; the asymmetry decision (D1) describes actual behavior. If the team later wants true HubApp
  soft-delete, that is a separate change (introduce `paranoid` consistently). Recorded so apply does
  not assume a soft-delete it cannot rely on.
- **HR-CODEGEN-001 reconciliation noise** on the edited generated delete handler/service. →
  Mitigation: keep the hand-written transaction block minimal and clearly commented as manually
  maintained (mirror the create handler); run `catalyst origin diff` per touched file.

## Migration Plan

1. Add `deprovision(applicationId, options)` to `IOAuthApplicationProvisioner` (port) — TDD the
   adapter implementation first (red → green).
2. Implement `deprovision()` in `OAuthApplicationProvisionerAdapter`; inject the four o-auth
   repositories (already provided in `OAuthModule`). No bridge/module wiring change.
3. Hand-edit `HubDeleteAppByIdHandler` (+ service if needed) to open the transaction, read the app,
   call `deprovision`, delete the HubApp — all in one transaction (TDD the handler).
4. Frontend: add warning copy (i18n es+en) to the existing delete confirmation dialog.
5. e2e: add `backend/test/hub-app-deprovisioning.e2e-spec.ts` (atomic deprovision, rollback intact,
   refresh gone, access untouched, code reusable).
6. Update `blueprint/hub/CONTEXT.md` "Soft delete" bullet (deprovision-on-delete now built).
7. Gates: **security-review** (destructive auth surface) → **code-review** (Medium) in fresh context.
   If the destructive surface proves to need dual scrutiny, escalate to **judgment-day**.
8. Commit → `/opsx:archive` → `/business-rules:promote` (derogate BR-HUB-APP-002, crystallize the 3
   new HUB rules).

**Rollback:** the change is additive (new port method, adapter logic, edited delete handler, copy).
Reverting the commit restores the metadata-only delete. No data migration; ships before any operator
relies on auto-deprovisioning.

## Open Questions

- **Does any o-auth repository expose a typed bulk-delete helper that already passes `force`?** D3
  assumes raw `.repository.destroy`. Apply should confirm no thinner typed primitive exists before
  reaching for the raw model (cheap check; the TokenRetentionService precedent suggests raw is the
  norm).
- **Should the e2e seed a real token via the token-issuance flow, or insert tokens via raw SQL?** Raw
  SQL is simpler and matches the provisioning e2e's style; the issuance flow is heavier but more
  realistic. Resolve in apply by what the e2e harness can set up without dragging the @Auth ESM
  surface.
- **Weight escalation:** start at Medium (security-review + code-review). If security-review flags the
  destructive cascade as needing adversarial dual scrutiny, escalate to judgment-day. Decide after the
  security-review pass.
