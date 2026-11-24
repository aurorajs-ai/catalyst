## Context

The HUB (milestone H0, archived) registers satellite apps as pure metadata. Milestone **H1**
(this change) makes registration also provision the satellite's OAuth identity in the `o-auth`
bounded context, so the app can do SSO via the Authorization Code flow described in
`blueprint/hub/CONTEXT.md` ("Registro de una aplicación").

Current state, verified on disk:

- `backend/src/@app/hub/app/**` and `@api/hub/**` already exist (CLI-generated CRUD on `HubApp`).
  `HubCreateAppHandler.main()` today calls `createService` then `findByIdService` — no transaction,
  no OAuth.
- The `o-auth` supplier already exposes the exact handlers/services the bootstrap seeder uses:
  `OAuthCreateApplicationHandler`, `OAuthCreateClientHandler`, `OAuthCreateApplicationClientService`
  (see `backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts` — the canonical 3-step sequence:
  application → client → pivot).
- Five cross-BC adapters already follow the **zero-leak** variant: each adapter lives under
  `@bridges/<supplier>/<module>/adapters/`, is registered AND exported in the supplier's module
  (`IamModule` / `OAuthModule`), and `BridgesModule` holds only the bridge `useExisting` entries +
  token exports. `OAuthModule` already imports into `BridgesModule`.
- `RepositoryOptions` (`@aurorajs.dev/core-back`) is an open interface
  (`{ auditing?; [key: string]: unknown }`); `HubCreateAppService.main` forwards
  `handlerMeta?.repositoryOptions` as `createOptions`, which `SequelizeCatalystRepository.create`
  spreads into Sequelize's `Model.create(values, options)`. So a `transaction` key threads through
  to Sequelize unchanged. The `Sequelize` instance is injectable (used in
  `@aurora/services/bootstrap.service.ts`).

### Pre-task reality check (IMPORTANT — corrects the briefing)

The briefing assumed the backend `o-auth/client` module was **stale** with `secret` still present
(model line 79–83, field-schema line 50, DTOs, graphql line 42 non-null) and listed a PRE-TASK to
regenerate the backend client and drop the DB column. **This is no longer true.** Commit `d5a0b48`
("refactor(o-auth): remove secret field from client DTOs and GraphQL schema") already removed
`secret` from the backend client model, field-schema, all four DTOs, the GraphQL fragment, and the
back lockfile. Verified: `grep -rni secret backend/src/@app/o-auth/client backend/src/@api/o-auth/client`
returns nothing. `b359028` did the frontend; `d5a0b48` did the backend.

Consequence: the planned PRE-TASK group is reduced to a **verification gate** (confirm backend client
has no `secret`, confirm nothing reads `OAuthClient.secret` — auth uses `OAuthApplication.secret`),
not a regeneration + DB-column-removal effort. No `oauth_clients.secret` column work is part of H1.

## Goals / Non-Goals

**Goals:**

- Make `HubApp` registration atomically provision `OAuthApplication` + `OAuthClient`
  (`AUTHORIZATION_CODE`) + pivot, in ONE Sequelize transaction with the `HubApp` write.
- Add the `applicationId` one-to-one anchor (`avoidConstraint`) on `HubApp`.
- Introduce a cross-BC **write port** `IOAuthApplicationProvisioner` (supplier territory) + adapter +
  bridge, mirroring the existing zero-leak adapters EXACTLY.
- Generate `OAuthApplication.secret` backend-side and return the credential bundle ONCE.
- Add `redirectUri` (required, absolute `http(s)`) to the register form + a show-once `.env` dialog.
- Establish and document the codebase's **first multi-write transaction** as a reusable pattern.

**Non-Goals:**

- No scope selection at registration (empty `scopeOptions`; configured later in `o-auth`).
- No retry / pending / saga / compensation state — provisioning is strictly all-or-nothing.
- No deprovision / revoke-on-delete flow (CONTEXT.md notes revoke-before-soft-delete as separate
  future work; H1 only covers the happy registration path + rollback).
- No PKCE or `/authorize` changes — H1 only WRITES the `redirect` that those flows validate.
- No backend `o-auth/client` regeneration or `oauth_clients.secret` DB work (already done upstream).
- H2 (favorites) and H3 (KPIs) are out of scope.

## Decisions

### D1 — Anchor on OAuthApplication, one-to-one, avoidConstraint

`HubApp` links to `OAuthApplication` (the holder of `code` = public `client_id` and `secret` =
client_secret), NOT to `OAuthClient`. New YAML field in `blueprint/hub/app.aurora.yaml`:

```yaml
- name: applicationId
  type: id
  nullable: false
  index: unique
  relationship:
    type: one-to-one
    aggregateName: OAuthApplication
    modulePath: o-auth/application
    field: application
    avoidConstraint: true
```

`avoidConstraint: true` makes the link navigable but emits **no physical FK**, keeping `hub` and
`o-auth` decoupled at the DB level (the same decoupling the M2M pivot already uses). Per
`catalyst-schema`, `id`-type fields carry no `length`; index name `hub_app_application_id` is well
under 63 chars. Regenerate with `catalyst generate back module --name=hub/app` and
`catalyst generate front module --name=hub/app`, then reconcile any `.origin`.

**Alternative considered:** anchor on `OAuthClient`. Rejected — the client is per-grant-type config
reachable via the pivot; the stable public identity (`code`/`secret`) lives on the application, which
is what the satellite's `.env` references.

### D2 — Cross-BC WRITE port in o-auth territory (zero-leak)

Per `catalyst-cross-bounded-context-ports` "Port variants": the HUB has no domain vocabulary for an
OAuth application — it relays data the supplier owns. That is a **write port**, so the port lives in
the **supplier's** territory and reuses the supplier's upstream input contract verbatim (no
hand-written near-duplicate DTO → no ACL drift, honoring HR-ACL-001).

Files (mirroring `iam-bounded-context-seeder` exactly):

```
@bridges/o-auth/application/ports/o-auth-application-provisioner.port.ts   ← interface
@bridges/o-auth/application/ports/o-auth-application-provisioner.token.ts  ← Symbol token
@bridges/o-auth/application/ports/index.ts                                 ← barrel
@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts  ← orchestrates 3 writes
@bridges/o-auth/application/index.ts                                       ← barrel
@bridges/providers/o-auth-application-provisioner.bridge.ts                ← useExisting entry
@bridges/providers/index.ts                                                ← add export
```

- Port interface `IOAuthApplicationProvisioner` with one method, e.g.
  `provision(input: OAuthProvisionInput, options: RepositoryOptions): Promise<OAuthProvisionResult>`.
  `input` carries `code`, `name`, `redirectUri` (+ defaults for `authUrl`/lifetimes resolved in the
  adapter from env). `options` threads the transaction (see D3). The return carries the generated
  `secret` and the created `applicationId`. Field types come from the canonical `@api/graphql`
  inputs (`OAuthCreateApplicationInput`, `OAuthCreateClientInput`) — no `as unknown as` (HR-ACL-001).
- Token `OAUTH_APPLICATION_PROVISIONER = Symbol('OAUTH_APPLICATION_PROVISIONER')`.
- Adapter `OAuthApplicationProvisionerAdapter implements IOAuthApplicationProvisioner`, injecting the
  same three o-auth providers the seeder uses, and executing the seeder's 3-step sequence
  (application → client → pivot) but passing `repositoryOptions: { ...options, transaction }` down to
  each so all three writes join the caller's transaction. The adapter is registered + exported in
  `OAuthModule.providers/exports` (zero-leak) and bridged in `BridgesModule` via `useExisting`.

This honors **HR-BRIDGES-001** (cross-BC wiring lives only in `@bridges/`; `@app/hub` never imports
`@app/o-auth`) and **HR-PORTS-001** (the HUB depends on the token, not the concrete adapter).

**Alternative considered:** a read-style consumer-shaped port in hub territory. Rejected per the
skill's decision rule — writes relaying supplier-owned data default to write port in supplier
territory.

### D3 — First multi-write transaction (the reusable pattern) — HR-MODES-001 COMPLY

This is the **codebase's first multi-write transaction**. The transaction ORIGINATES in
`HubCreateAppHandler` and TRAVELS THROUGH THE PORT:

1. Handler injects the `Sequelize` connection and `OAUTH_APPLICATION_PROVISIONER` token.
2. Handler runs `sequelize.transaction(async (t) => { ... })`.
3. Inside the callback: persist the `HubApp` via `createService.main(payload, { ...meta,
   repositoryOptions: { ...meta.repositoryOptions, transaction: t } })`, then call
   `provisioner.provision(input, { ...meta.repositoryOptions, transaction: t })`, then write back
   `applicationId` onto the just-created `HubApp` (or compose the payload so the id is known before
   the write — the handler decides the id, so `applicationId` can be set before persisting both).
4. Any throw inside the callback rolls the whole transaction back → no orphan rows.

**Why a real transaction here, when token issuance uses best-effort?** The existing precedent at
`backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-password.service.ts:63`
("Best-effort sequential — no transaction") is a deliberate **hot-path** trade-off: token issuance
runs on every login, and the sibling `authorization-code` service documents (lines 111–122) that the
fail-closed single-use guard makes a transient mid-sequence failure self-correcting on retry. **That
rationale does NOT apply here.** App registration is an **infrequent admin operation**, not a hot
path; a half-provisioned app (HubApp without its OAuth identity, or vice-versa) is a corruption that
needs manual cleanup and breaks the single-owner invariant. Correctness dominates throughput → a real
transaction is the right call. We are in **Solution mode** (HR-MODES-001 COMPLY): the transaction is
the minimum architecture H1 imperatively requires; we add no generic transaction framework, just this
one orchestration.

**Pattern to document for reuse:** "open the transaction in the handler that owns the use case; thread
it as `repositoryOptions.transaction` through every service and cross-BC port; the port contract takes
`RepositoryOptions` so the transaction crosses the BC boundary without leaking Sequelize types into
the consumer." This is the template the next multi-write use case follows.

**Alternative considered:** saga / compensating deletes. Rejected — over-engineered for a single-node,
single-DB operation where a DB transaction gives true atomicity for free.

### D4 — Secret generated backend-side, returned once

The adapter generates a cryptographically strong secret (the `OAuthApplication.secret`) during
provisioning; the create response surfaces the bundle `{ OAUTH_ISSUER_URL, OAUTH_APPLICATION_CODE,
OAUTH_APPLICATION_SECRET, OAUTH_REDIRECT_URI }` exactly once. `OAUTH_ISSUER_URL` comes from config/env;
`OAUTH_APPLICATION_CODE` = `HubApp.code`; `OAUTH_REDIRECT_URI` = the form's `redirectUri`. No HUB read
operation returns the secret. (Note: `OAuthApplication` stores `secret` as authored; the
`type: 'password'` masking question lives in `o-auth` and is out of H1 scope — H1 only needs the
secret value once at creation time, surfaced from the provision result before any masking on
subsequent reads.)

### D5 — redirectUri validation (frontend + backend)

`redirectUri` is required and must be an absolute `http(s)` URL. Validate on the frontend (form
validator) AND on the backend before provisioning (defense in depth; the frontend validator is UX,
the backend is the gate). The persisted `OAuthClient.redirect` is the value that
**BR-OAUTH-AUTHCODE-005** (exact-match, no-fragment, anti open-redirect at `/authorize`) and
**BR-OAUTH-HUBSESSION-002** (same-origin baseline for `post_logout_redirect_uri`) read at runtime. H1
`mantiene` both rules — it only WRITES the value; it does not relax their checks.

### D6 — Show-once credential dialog (frontend)

After a successful registration the `hub/app` detail/list flow opens a dialog rendering the `.env`
block + a copy button, sourced from the create response. The dialog is the ONLY place the secret is
shown. This is hand-written component logic on top of the generated module (HR-CODEGEN-001: edit the
generated files in place; `.origin` reconciles). Compose per
`catalyst-form-composer-auditor` + `catalyst-data-layer` (mutation returns the bundle; show dialog on
success). Register the form change in the form-composer audit pass.

### D7 — Test strategy & runner

Runner: **`pnpm --filter aurora-back test`** (backend) — backend `package.json` declares
`"test": "jest"` and the package name is `aurora-back`. Frontend dialog logic uses the frontend
workspace runner. **TDD is mandatory** for ALL hand-written logic (Complex change): red → green →
refactor, scoped to the file under test (`--filter`/path), never the whole suite.

Hand-written logic to cover (test-first):

- **Adapter** (`OAuthApplicationProvisionerAdapter`): asserts it calls the three o-auth providers in
  order with the SAME transaction in `repositoryOptions`, generates a secret, and returns the bundle.
  Mock the three providers (object literals) per `catalyst-cross-bounded-context-ports` testing
  section.
- **Handler** (`HubCreateAppHandler`): asserts (a) success commits HubApp + provision in one
  transaction and sets `applicationId`; (b) a provisioner throw rolls back (HubApp not persisted);
  (c) rejects a non-absolute `redirectUri`. Mock the `Sequelize.transaction` to run the callback and
  capture commit/rollback; mock the port via its token. **Per the Jest+@Auth ESM limitation (project
  memory): test the HANDLER directly, NOT the @Auth-decorated resolver/controller** — the auth module
  drags untransformed ESM into ts-jest. Cover the transport by code-review + smoke.
- **Secret generation**: deterministic test via stubbing the RNG/generator; assert shape + that two
  registrations get distinct secrets.
- **URL validation**: table of accepted/rejected `redirectUri` values.
- **Frontend dialog**: renders the bundle from the response, copy button copies the full `.env`
  block, dialog is the only secret surface.

Decorator-fires-in-TestingModule gotcha (`catalyst-backend-testing`): `@ApplySchema`/`@EmitEvent` on
`HubCreateAppHandler.main` run inside `TestingModule`; provide `EventEmitter2` as a mock and assert on
the post-sanitize shape.

## Risks / Trade-offs

- **First transaction → repository/Sequelize transaction support is assumed, not yet exercised.** →
  Verified statically: `createOptions` is spread into `Model.create(values, options)` and Sequelize
  honors `options.transaction`. Mitigation: the adapter/handler tests assert the transaction is
  threaded; an e2e/smoke confirms a real rollback leaves no rows.
- **Secret exposure if the dialog is dismissed before copy.** → Acceptable by design (CONTEXT.md:
  never retrievable again). Mitigation: dialog copy-all button + explicit "this is shown once"
  warning; future work could allow secret rotation (out of H1 scope).
- **`avoidConstraint` means no DB-level integrity** between `HubApp.applicationId` and the
  application. → Accepted, mirrors the existing M2M pivot decoupling; the unique index on
  `applicationId` + the atomic transaction keep the link consistent at write time.
- **Briefing/repo drift on the PRE-TASK.** → Resolved (see "Pre-task reality check"): the backend
  client is already secret-free; the task collapses to a verification gate. Recorded so apply does
  not waste effort regenerating an already-clean module or chasing a non-existent DB column.
- **HR-CODEGEN-001 reconciliation noise** after adding `applicationId` and editing the generated
  create handler. → Mitigation: edit generated files in place, run `catalyst origin diff` per file,
  keep hand-written transaction logic minimal and clearly commented as manually maintained.

## Migration Plan

1. Edit `blueprint/hub/app.aurora.yaml` (add `applicationId`); `catalyst generate back/front module
   --name=hub/app`; reconcile `.origin`. DB gets a new `application_id` column (unique index, no FK).
2. Add the cross-BC write port + adapter + bridge; register/export the adapter in `OAuthModule`; add
   the bridge entry + token export in `BridgesModule`.
3. Hand-edit `HubCreateAppHandler` to open the transaction, persist HubApp, call the port, set
   `applicationId`, generate + return the credential bundle (TDD).
4. Frontend: add `redirectUri` to the form (+ validator) and the show-once dialog (TDD).
5. Verification gate: confirm backend `o-auth/client` has no `secret` and nothing reads
   `OAuthClient.secret`.
6. Gates: `judgment-day` (Complex dual review) → commit → `/opsx:archive` →
   `/business-rules:promote` (crystallize the three new HUB rules declared in the proposal).

**Rollback:** the change is additive (new field, new bridge files, edited create handler). Reverting
the commit + dropping the `application_id` column restores H0 behavior; no data migration is needed
because H1 ships before any satellite app depends on it.

## Open Questions

- **Secret generation primitive**: which generator for `OAuthApplication.secret` (e.g. `crypto.
  randomBytes` hex/base64url length)? Apply should match whatever `o-auth` expects when the satellite
  presents `client_secret` at `/token`. Resolve by reading how `OAuthApplication.secret` is compared
  in `o-auth` (the bootstrap seeder compares literally) before fixing the generator.
- **`OAUTH_ISSUER_URL` source**: confirm the exact config/env key the HUB reads to populate the
  bundle (the satellite's immutable `.env` value). Resolve in apply by locating the existing OAuth
  issuer config.
- **Where the success dialog is triggered** (list page after create-redirect vs. detail dialog): pick
  the spot that already receives the create-mutation response without an extra round-trip.
