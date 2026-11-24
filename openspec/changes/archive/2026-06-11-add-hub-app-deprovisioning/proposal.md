## Why

H1 (`add-hub-oauth-provisioning`, archived) made registering a `HubApp` atomically PROVISION its
OAuth identity (`OAuthApplication` + `OAuthClient` + pivot) in one Sequelize transaction. But the
reverse path is unguarded: deleting a `HubApp` today leaves its OAuth identity orphaned in `o-auth`.
The orphaned `OAuthApplication.code` keeps occupying the unique `code` namespace (the same code can
never be re-registered) and the satellite's clients/tokens stay valid even though the app is gone
from the catalog. `blueprint/hub/CONTEXT.md` (line 235-236) already flags this: *"revocar el cliente
OAuth es una operación separada que debe ocurrir antes del soft delete"* — that separate operation
has never been built. This change builds it as the mirror of H1: deletion automatically
DEPROVISIONS the OAuth identity, atomically.

## What Changes

- **Atomic OAuth deprovisioning on delete.** The HUB `delete-app` use case becomes the single owner
  of OAuth-identity deprovisioning for satellite apps. Deleting a `HubApp` now performs all of the
  following in **one all-or-nothing Sequelize transaction**: the `HubApp` delete itself, plus —
  through the cross-BC write port into `o-auth` — the HARD delete of the linked `OAuthApplication`,
  its `OAuthClient`(s), the `OAuthApplicationClient` pivot row(s), AND the **revocation (hard
  delete)** of every REFRESH token belonging to those clients. Any throw rolls the whole transaction
  back; no half-deprovisioned state.

- **Deliberate delete asymmetry (HubApp soft vs OAuth hard).** The decided semantics are: `HubApp`
  keeps soft-delete history (catalog memory), while the OAuth credentials disappear *for real* (hard
  delete, `force: true`). Mirror of provisioning's asymmetry. **Reality note (verified, see
  `design.md` D1):** the catalyst-generated models are NOT Sequelize-`paranoid` at runtime, so a HUB
  delete is physically a hard delete today. This change adds an explicit decision about that
  asymmetry and documents the drift; it does NOT silently change `HubApp` delete semantics.

- **Refresh tokens revoked; access tokens left to expire.** Refresh tokens are the renewal vector —
  if they survive, a deleted app's session can be renewed indefinitely. They are hard-deleted in the
  transaction (criteria: refresh tokens whose `access_token.client_id` ∈ the app's clients). Access
  tokens are short-lived and are deliberately LEFT to expire naturally; the existing
  `TokenRetentionService` (`backend/src/@app/o-auth/shared/services/token-retention.service.ts`)
  purges them later on its daily cron. Revoking access tokens synchronously buys nothing and widens
  the destructive surface.

- **Side benefit — code reuse.** Hard-deleting the `OAuthApplication` frees its unique `code`, so the
  same code can be re-registered later. (Soft-deleting it would keep the `code` occupied forever.)

- **Documented side effect — dangling `applicationId` on archived HubApps.** A soft-deleted `HubApp`
  retains `applicationId` pointing to a now hard-deleted `OAuthApplication`. Because the link is
  `avoidConstraint: true` (no physical FK), this raises no DB error; reads that `include` the
  association return `null` for historical rows. Accepted and documented.

- **`deprovision()` added to the existing cross-BC write port.** `IOAuthApplicationProvisioner`
  (`@bridges/o-auth/application/ports/`) gains `deprovision(applicationId, options)`; the existing
  adapter (`@bridges/o-auth/application/adapters/`) implements it, orchestrating the deletes mirroring
  how `provision()` orchestrates the creates. The transaction travels through the port exactly like
  H1 (`repositoryOptions.transaction`).

- **Frontend warning copy.** The `hub/app` delete confirmation dialog already exists. We add copy
  (i18n es+en) warning the operator that credentials and SSO die immediately and irreversibly.

## Capabilities

### New Capabilities

- `hub-app-deprovisioning`: deleting a `HubApp` atomically deprovisions its `o-auth` identity — hard
  delete of `OAuthApplication` + its `OAuthClient`(s) + pivot row(s) + revocation (hard delete) of
  the application's refresh tokens — via a new `deprovision()` method on the cross-BC write port,
  inside the same transaction as the `HubApp` delete. Access tokens are left to expire. Single-owner:
  the HUB delete-app use case is the only route that deprovisions satellite OAuth identities.

### Modified Capabilities

- `hub-app-registry`: the registry's lifecycle is extended with a deletion contract. Deleting a
  registered satellite app is no longer a metadata-only delete; it now triggers the atomic
  deprovision-and-rollback behavior above, and frees the `code` for re-registration.
- `hub-oauth-provisioning`: extended with the symmetric teardown. The single-owner invariant
  (provision via HUB create only) gains its mirror (deprovision via HUB delete only); the transaction
  pattern that H1 established for creates is reused for deletes.

## Business rules affected

The `hub/app` catalog (`blueprint/hub/business-rules/app.md`) and the `o-auth` catalog were consulted
via `blueprint/business-rules-index.json`. Affected `hub/app` rules:

- **BR-HUB-APP-002** — `deroga`. Current statement scopes single-ownership to *provisioning* only
  ("el create-app del HUB es el único dueño de la **provisión** OAuth"). This change extends the
  invariant to BOTH directions (provision AND deprovision). Per catalog convention #7 (semantic
  change = derogate + create new, never edit the `Enunciado` in place), it is derogated and replaced
  by a new rule covering both directions.
- **BR-HUB-APP-001** — `mantiene`. The atomic-provisioning rule is referenced (the new
  deprovisioning rule is its mirror) but its statement is untouched.
- **BR-HUB-APP-003** — `mantiene`. The one-time-secret rule is unaffected; deprovisioning destroys
  the secret along with the application but does not change how it is issued.

`o-auth` rules: **BR-OAUTH-AUTHCODE-005** and **BR-OAUTH-HUBSESSION-002** — `mantiene` (referenced,
untouched). They validate the `redirect` value at runtime; deprovisioning removes the client that
holds it but does not relax their checks. The token-revocation catalog (`oauth-token-revocation`
spec / rules) was consulted: this change adds a NEW revocation trigger (app deletion) that is
orthogonal to the existing per-token revocation paths; no contradiction.

Conflict detection (mandatory): no contradiction found. The only semantic tension —
BR-HUB-APP-002's provisioning-only scope vs. the new two-directional ownership — is resolved by the
`deroga`+`Nuevas` pair below, not an exception. No HUB rule forbids hard-deleting OAuth credentials.

### Nuevas

New rules to crystallize post-archive via `/business-rules:promote`:

- en `hub/app` — Dueño único de la provisión Y la deprovisión: el create-app del HUB es la única ruta
  que provisiona la identidad OAuth de un satélite, y el delete-app del HUB es la única ruta que la
  deprovisiona; ningún otro handler/servicio/script crea ni borra `OAuthApplication`/`OAuthClient`
  satélite. (Reemplaza a BR-HUB-APP-002, ampliando su alcance a las dos direcciones.)
- en `hub/app` — Deprovisión OAuth atómica al borrar un HubApp: el delete-app ejecuta en una única
  transacción Sequelize todo-o-nada el borrado del `HubApp` (soft delete, historial) más el HARD
  delete de su `OAuthApplication` + `OAuthClient`(s) + pivot + la revocación (hard delete) de los
  refresh tokens de esos clients; un fallo en cualquier escritura revierte todo. Los access tokens NO
  se borran: se dejan expirar y los purga `TokenRetentionService`.
- en `hub/app` — Asimetría de borrado deliberada: el `HubApp` conserva historial (soft delete) pero
  las credenciales OAuth desaparecen de verdad (hard delete, `force: true`), liberando el `code`
  único para re-registro. Un `HubApp` archivado conserva un `applicationId` que apunta a un
  `OAuthApplication` físicamente borrado (sin error de FK por `avoidConstraint`; los reads con
  `include` devuelven `null` en filas históricas).

## Harness rules applicable

Touched paths: `backend/src/@bridges/**`, `backend/src/@app/hub/**`, `backend/src/@app/o-auth/**`,
`blueprint/hub/**`, `backend/test/**`, `frontend/src/app/**`. Governing ACTIVE rules (via `byPath`):

- **HR-BRIDGES-001** (blocking) — **COMPLY**. The `deprovision()` cross-BC write lives entirely under
  `@bridges/` (port + adapter). `@app/hub` never imports `@app/o-auth`; the HUB delete handler injects
  only the `OAUTH_APPLICATION_PROVISIONER` token. The adapter (o-auth territory) is the only code that
  touches o-auth internals.
- **HR-ACL-001** (blocking, content-blocked) — **COMPLY**. The adapter uses canonical o-auth services
  and `@api/graphql` types; no `as unknown as` double cast. The refresh-token criteria use the
  repository's typed `where`/`get`, not a cast.
- **HR-CODEGEN-001** (blocking) — **COMPLY**. The convergence point is the generated
  `hub-delete-app-by-id.handler.ts` (+ service); per HR-CODEGEN-001 the generated file IS editable and
  `.origin` reconciles — we edit it in place, clearly marking the hand-written transaction block, as
  H1 did with the create handler. No shadow module. No YAML/regeneration needed (no new field).
- **HR-FLOWS-001** (blocking) — **COMPLY**. No hand-written protocol-flow transport is added.
  Deprovisioning rides on the existing generated `delete` operation plus the existing cross-BC port
  (a new method on it), exactly mirroring how H1 rode the generated `create`.
- **HR-MODULES-001** (blocking) — **COMPLY**. No new module, no shadow module. The new port method
  and adapter logic live in the existing `@bridges/o-auth/application` slice.
- **HR-BARRELS-001** (informational) — **COMPLY**. No new export files needed (the port/adapter
  barrels already exist); any new symbol routes through the existing `@bridges` sub-barrels.
- **HR-MODES-001** (informational) — **COMPLY**. We are in **Solution mode**. The change reuses H1's
  port + transaction machinery and adds only the deprovision orchestration the requirement
  imperatively needs; no generic teardown framework is introduced. The hard-delete-with-`force`
  mechanism reuses the proven `TokenRetentionService` pattern (`repo.repository.destroy({ where,
  force: true, transaction })`), not a new abstraction.

No `HR-MODGRAPH-001` / `HR-PORTS-001` concern: this change touches no `frontend/src/@aurora/**` paths
and adds no module-graph edges beyond the already-wired bridge.

## Impact

- **Backend (`o-auth` supplier)**: `IOAuthApplicationProvisioner` port gains `deprovision(applicationId,
  options)` (+ a small result/criteria type if needed). The existing
  `OAuthApplicationProvisionerAdapter` implements it: resolve the app's clients via the pivot, find &
  hard-delete their refresh tokens (`force: true`, threaded transaction), then hard-delete pivot →
  client(s) → application — all on the caller's transaction. No new service files in `@app/o-auth`
  (uses existing delete services + repository-level `destroy` with `force`, since no bulk delete
  service exists for refresh-token/client — see `design.md` D3). `OAuthModule` exports are unchanged
  (the adapter is already exported).
- **Backend (`hub` consumer)**: hand-edit the generated `HubDeleteAppByIdHandler` (+ service) to open
  a Sequelize transaction, read the app (capture `applicationId`), call
  `provisioner.deprovision(applicationId, { ...repoOptions, transaction })`, then soft/hard-delete the
  `HubApp` — all in one transaction. Mirrors `HubCreateAppHandler`'s manually-maintained block.
- **Frontend (`hub/app`)**: add warning copy (i18n es+en) to the existing delete confirmation dialog
  (`app-list.component.ts`); no new component. The `DeleteConfirmation` key already exists.
- **DB**: no schema change. No new column, no FK. Hard deletes are physical `DELETE` statements;
  `HubApp` keeps its `deleted_at` semantics.
- **Tests** (TDD mandatory): adapter deprovision orchestration + transaction threading + refresh-token
  criteria; handler transaction/rollback; e2e (real DB) proving atomic deprovision, rollback leaves
  everything intact, refresh tokens gone, access tokens untouched, code reusable after delete.
- **Business rules**: BR-HUB-APP-002 derogated + 3 new rules crystallized post-archive via
  `/business-rules:promote`. `blueprint/hub/CONTEXT.md` "Soft delete" bullet updated to reflect that
  deprovision-on-delete is now built (not a separate manual step).
