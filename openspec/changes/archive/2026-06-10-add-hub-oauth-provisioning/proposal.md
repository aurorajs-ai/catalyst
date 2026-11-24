## Why

When a satellite application is registered in the HUB it can do nothing useful yet: it has no OAuth
identity, so it cannot participate in the SSO (Authorization Code) flow described in
`blueprint/hub/CONTEXT.md` ("Registro de una aplicación"). Today a `HubApp` is just metadata. This
change (milestone **H1** of the HUB; H0 registry+dashboard is archived) makes registration
**provision the satellite's OAuth identity** in the `o-auth` bounded context atomically, and hand
the operator the one-time credentials the satellite needs in its `.env`.

## What Changes

- **Atomic OAuth provisioning on register.** The HUB `create-app` use case becomes the single owner
  of OAuth-client provisioning for satellite apps. Registering a `HubApp` now performs **four writes
  in one Sequelize transaction** (all-or-nothing, no retry/pending state): the `HubApp` itself, plus
  — through a cross-BC write port into `o-auth` — an `OAuthApplication`, an `OAuthClient`
  (`AUTHORIZATION_CODE` grant), and the `OAuthApplicationClient` pivot. The transaction originates in
  the HUB create handler and travels through the port (the port contract accepts the transaction
  context; `o-auth` repositories already honor `repositoryOptions.transaction`).
- **New `applicationId` anchor on `HubApp`.** A new YAML field `applicationId` (`type: id`,
  `nullable: false`, `index: unique`) declares a **one-to-one** navigation to `o-auth/application`
  with `avoidConstraint: true` (navigable, **no physical FK** — the two BCs stay decoupled at the DB
  level). The `code` of the provisioned `OAuthApplication` equals `HubApp.code` (= public
  `client_id`).
- **Cross-BC write port + adapter (`o-auth` territory).** A new write port
  `IOAuthApplicationProvisioner` under `@bridges/o-auth/application/ports/`, an adapter under
  `@bridges/o-auth/application/adapters/` that orchestrates the 3 `o-auth` writes (mirroring the
  canonical sequence in `o-auth-bootstrap.seeder.ts`), a bridge entry in `@bridges/providers/`, and
  registration in the existing `BridgesModule`. The HUB handler injects only the port token.
- **Auto-generated secret, shown ONCE.** `OAuthApplication.secret` is generated backend-side during
  provisioning and returned ONCE in the create response. The frontend shows a **show-once dialog**
  after registration with the full `.env` block (`OAUTH_ISSUER_URL`, `OAUTH_APPLICATION_CODE`,
  `OAUTH_APPLICATION_SECRET`, `OAUTH_REDIRECT_URI`) plus a copy button. The secret is never
  retrievable again from the HUB.
- **`redirectUri` added to the register form.** Required, must validate as an absolute `http(s)` URL.
  This is the value that `BR-OAUTH-AUTHCODE-005` and `BR-OAUTH-HUBSESSION-002` validate at runtime in
  `o-auth`. `client_id` is `HubApp.code`; `authUrl` and token lifetimes default from config/env (not
  form fields). The provisioned client is born with **empty `scopeOptions`** — the operator
  configures scopes later in the `o-auth` module.

## Capabilities

### New Capabilities

- `hub-oauth-provisioning`: registering a `HubApp` atomically provisions its `o-auth` identity
  (application + authorization_code client + pivot) via a cross-BC write port, links it through
  `applicationId` (one-to-one, `avoidConstraint`), generates the application secret backend-side, and
  returns the credential bundle ONCE. Single-owner: the HUB create-app use case is the only route
  that provisions OAuth clients for satellite apps.

### Modified Capabilities

- `hub-app-registry`: the "Register a satellite application" requirement is extended — registration
  now requires a `redirectUri`, carries the new `applicationId` link, and its success path is the
  atomic 4-write transaction above. The create response gains the one-time credential bundle.

## Business rules affected

H1 CONSUMES two existing `o-auth` rules (it produces the `redirect` value they validate at runtime)
without modifying either:

- `BR-OAUTH-AUTHCODE-005` — `mantiene`. The HUB writes `OAuthClient.redirect` from the form's
  `redirectUri`; `/authorize` later validates the presented `redirect_uri` is an exact, absolute
  `http(s)` match against this stored value. The HUB sets the value; the rule still owns its
  validation. No change to the rule.
- `BR-OAUTH-HUBSESSION-002` — `mantiene`. The same stored `redirect` is the same-origin baseline for
  `post_logout_redirect_uri`. The HUB sets it; the rule still owns its validation. No change.

Conflict detection (mandatory): the `o-auth` catalog (`authorization-code.md`, `hub-session.md`) and
the as-yet-empty `hub` catalog were consulted via `blueprint/business-rules-index.json`. No
contradiction: H1 only WRITES the `redirect` these rules read; it neither relaxes the exact-match nor
the same-origin checks. No HUB rule governs `blueprint/hub/` today.

### Nuevas

New rules to crystallize post-archive via `/business-rules:promote`:

- `BR-HUB-APP` en `hub/app` — Provisión OAuth atómica: el alta de un `HubApp` y la creación de su
  `OAuthApplication` + `OAuthClient` (authorization_code) + pivot ocurren en una única transacción
  todo-o-nada; un fallo en cualquier escritura revierte el alta completa (sin estado pendiente).
- `BR-HUB-APP` en `hub/app` — Dueño único de la provisión: el caso de uso "registrar app" del HUB es
  el único punto que crea el cliente OAuth de una app satélite; no existe segunda ruta que cree
  clients para evitar drift entre HUB y `o-auth`.
- `BR-HUB-APP` en `hub/app` — Secreto de un solo envío: el `OAuthApplication.secret` se genera en el
  backend durante la provisión y se devuelve UNA sola vez en la respuesta de alta; nunca vuelve a ser
  recuperable desde el HUB.

## Harness rules applicable

Touched paths: `backend/src/@bridges/**`, `backend/src/@app/hub/**`, `backend/src/@api/hub/**`,
`blueprint/hub/**`, `frontend/src/app/**`. Governing ACTIVE rules (via `byPath`):

- `HR-BRIDGES-001` (blocking) — **COMPLY**. The cross-BC write port + adapter + bridge live entirely
  under `@bridges/`; `@app/hub` never imports `@app/o-auth`. The HUB handler injects the port token
  only.
- `HR-PORTS-001` (blocking) — **COMPLY**. Cross-layer dependency is inverted via a port token; the
  adapter is the only concrete implementation and is wired by `useExisting`.
- `HR-ACL-001` (blocking) — **COMPLY**. The adapter and DTOs use the canonical `@api/graphql` types
  (`OAuthCreateApplicationInput`, etc.); no `as unknown as` double cast. The write port reuses the
  supplier's upstream input shape verbatim (no near-duplicate local DTO).
- `HR-CODEGEN-001` (blocking) — **COMPLY**. The `applicationId` field is added in
  `blueprint/hub/app.aurora.yaml` and the hub module is regenerated with `catalyst generate`; generated
  files are edited in place and `.origin` reconciles. The hand-written transaction orchestration in
  the create handler is the only non-generated logic.
- `HR-BARRELS-001` (informational) — **COMPLY**. New port/adapter exports go through `@bridges`
  sub-barrels; no deep-path imports.
- `HR-MODES-001` (informational) — **COMPLY**. We are in **Solution mode**; the change stays within
  the established cross-BC pattern and adds only the architecture H1 imperatively requires (the first
  multi-write transaction), justified in `design.md`.

No `HR-FLOWS-001` / `HR-MODULES-001` concern: H1 adds no hand-written protocol-flow transport and no
shadow module — provisioning rides on the existing generated `create` operation plus a cross-BC port.

## Impact

- **Schema**: `blueprint/hub/app.aurora.yaml` gains `applicationId` (one-to-one → `o-auth/application`,
  `avoidConstraint`). Regenerate the hub module (back + front).
- **Backend (`o-auth` supplier)**: new write port `IOAuthApplicationProvisioner`
  (`@bridges/o-auth/application/ports/`), adapter (`@bridges/o-auth/application/adapters/`)
  orchestrating `OAuthCreateApplicationHandler` + `OAuthCreateClientHandler` +
  `OAuthCreateApplicationClientService` under a shared transaction; `OAuthModule` registers + exports
  the adapter (zero-leak variant, matching the existing five adapters); `BridgesModule` gains the
  bridge entry + token export.
- **Backend (`hub` consumer)**: `HubCreateAppHandler` opens a Sequelize transaction, persists the
  `HubApp`, calls the port to provision OAuth, writes back `applicationId`, generates the secret, and
  returns the credential bundle in the create response. This is the **codebase's first multi-write
  transaction** (documented in `design.md`).
- **Frontend (`hub/app`)**: register form gains `redirectUri` (required, absolute-`http(s)`
  validator); a show-once credential dialog renders the `.env` block + copy button from the create
  response.
- **DB**: a new `application_id` column on the hub apps table (unique index, no physical FK per
  `avoidConstraint`). No change to `oauth_clients` (the backend client module already has no `secret`
  — see `design.md` "Pre-task reality check").
- **Tests** (Complex change, TDD mandatory): handler transaction/rollback, adapter orchestration,
  secret generation, URL validation, frontend dialog logic.
