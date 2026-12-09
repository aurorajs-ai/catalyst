## Why

`IamAccount.dPermissions` is a denormalized snapshot of an account's effective permissions, derived from its roles → role-permissions. Today it is recomputed in only three places: account create, account update with `roleIds`, and the admin bootstrap seeder. None of those fire when a role's *content* changes (a permission is added to or removed from a role). The result: if an admin grants a new permission to a role, every account holding that role keeps a **stale** `dPermissions` snapshot indefinitely — the new permission never reaches the account, and a removed permission is never revoked from it. Authorization decisions read this snapshot (`AuthorizationPermissionsGuard` checks `user.dPermissions.all`), so accounts silently authorize against an outdated permission set until something unrelated touches the account row.

We recompute `dPermissions` at **token issuance**: every login and every access-token renewal refreshes the snapshot from the account's current roles → permissions. Token issuance is the natural, already-existing choke point where an account's identity is re-materialized; piggy-backing the recompute there closes the staleness window to "until the next token issuance" without introducing any new event infrastructure.

## What Changes

- The cross-BC account loader (`IAccountLoader` port, implemented by `IamAccountLoaderAdapter` in IAM territory) gains an explicit, opt-in recompute path: when invoked with a `refreshPermissions` option, it loads the account's roles **with their permissions**, recomputes `dPermissions` via the existing `iamCreatePermissionsFromRoles(roles)`, and persists the new snapshot **only if it changed** (`Obj.diff`), returning the freshened `AuthenticatedAccount`.
- All three token-issuance grant services (`OAuthCreateTokenPasswordService`, `OAuthCreateTokenAuthorizationCodeService`, `OAuthCreateTokenRefreshService`) call the loader with `refreshPermissions: true` at their existing `loadById` step. No grant semantics change — the recompute is an additional step layered on the already-loaded account, never a new failure mode.
- **Availability over freshness**: if the recompute fails (role lookup error, persistence error), token issuance still succeeds with the **stored** snapshot. The denormalization never blocks a login.
- The per-request guard cache (`jwt-account:<id>`, 5-minute TTL in both the local-provider and aurora-hub strategy adapters) is **left to expire naturally** — no explicit invalidation. The residual staleness window after a recompute is therefore bounded at ≤5 minutes (the TTL), down from "indefinite".
- Fix the lying field description in `blueprint/iam/account.aurora.yaml`: the `dPermissions` description currently claims "Automatically recalculated when roles or role permissions change", which was never true. Rewrite it to describe the REAL contract after this change: recalculated on account create, on account update with `roleIds`, and on every token issuance.

## Capabilities

### New Capabilities
- `account-loader-permission-refresh`: the opt-in recompute behavior of the cross-BC `IAccountLoader` port — when and how `dPermissions` is recomputed from current roles→permissions during a load, the write-only-if-changed rule, and the fail-soft (availability-over-freshness) contract.

### Modified Capabilities
- `oauth-token-issuance`: the password, authorization_code, and refresh_token grant flows additionally refresh the account's `dPermissions` snapshot at issuance. The token response shape, RFC 6749 compliance, and all existing grant validations are unchanged; this adds a refresh side-effect, not a new requirement on the wire.

## Business rules affected

- `BR-OAUTH-AUTHCODE-001` (single-use code), `BR-OAUTH-AUTHCODE-002` (code expiry), `BR-OAUTH-AUTHCODE-003` (clientId/redirect_uri binding), `BR-OAUTH-AUTHCODE-004` (PKCE S256), `BR-OAUTH-AUTHCODE-005` (`/authorize` validation) — **mantiene**. This change adds a recompute step to the authorization_code grant's account-load step; it does not alter any code-consumption, binding, expiry, or PKCE invariant. All five remain exactly as written.

### Nuevas
- `BR-IAM-ACCOUNT` en `iam/account` — `dPermissions` se recalcula en cada emisión de token (login y renovación). Invariante de corrección de autorización: el snapshot denormalizado se refresca desde los roles→permisos vigentes en cada password / authorization_code / refresh_token grant, y se persiste solo si cambió; un fallo del recálculo no bloquea la emisión (se emite con el snapshot almacenado).

## Harness rules applicable

- `HR-PORTS-001` (active, blocking) — **COMPLY**. The recompute lands behind the existing `IAccountLoader` port (`@aurora/modules/authentication/domain/ports`) and is implemented in its adapter; the o-auth grant services keep consuming the port by token, never importing IAM internals directly. The cross-layer `@aurora ↔ @app` dependency stays resolved by port + adapter.
- `HR-BRIDGES-001` (active, blocking) — **COMPLY**. The recompute logic lives in `@bridges/iam/account/adapters/iam-account-loader.adapter.ts` (IAM's outward-facing slice, supplier side), where the roles→permissions computation semantically belongs. o-auth does not gain any new IAM import; it only passes a flag through the existing port method. No new `imports: [OtherBcModule]` and no wholesale service export are introduced.
- `HR-CODEGEN-001` (active, blocking) — **COMPLY**. The only generated artifact touched indirectly is the regenerable output downstream of `blueprint/iam/account.aurora.yaml` (the field-schema/model description comment). The YAML is the source of truth; the edit is a `description`-only change and the next `catalyst generate` reconciles the generated comment via `.origin`. No generated file is hand-edited to encode logic, and no shadow module is created.
- `HR-MODES-001` (active, informational) — **COMPLY**. Solution mode: a targeted recompute behind the existing port, reusing the existing `iamCreatePermissionsFromRoles` function and the existing `Obj.diff` write-only-if-changed pattern already proven in `IamUpdateAccountByIdHandler`. No speculative generalization, no generic event-cascade machinery. Event-driven cascade on role mutations is recorded as an explicit non-goal.

## Impact

- **Code (backend)**:
  - `backend/src/@aurora/modules/authentication/domain/ports/account-loader.port.ts` — extend `IAccountLoader.loadById` signature with an optional `{ refreshPermissions?: boolean }` option.
  - `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts` — implement the opt-in recompute (load roles WITH permissions, recompute, diff, persist-if-changed, fail-soft) and inject the IAM services needed to read roles-with-permissions and persist the snapshot.
  - `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-password.service.ts`, `...-authorization-code.service.ts`, `...-refresh.service.ts` — pass `refreshPermissions: true` at their `loadById` call.
- **Schema**:
  - `blueprint/iam/account.aurora.yaml` — rewrite the `dPermissions` field `description` to state the real contract.
- **Unchanged**: token response shapes, JWT claims (`{ aci }` only), the `jwt-account:<id>` 5-min guard cache (natural expiry), all OAuth grant validations and BRs.
- **Tests**: unit tests for the adapter recompute path (recompute-on-flag, no-op-when-unchanged, fail-soft-returns-stored) and for the three grant services passing the flag; the YAML description change is non-behavioral.
- **Non-goals (explicit FUTURE)**: event-driven cascade that recomputes `dPermissions` for all affected accounts the moment a role's permissions change (exploration option 2). Out of scope here; this change closes the window at token issuance, not at role-mutation time. Also out of scope: invalidating the `jwt-account:<id>` cache on recompute (left to natural ≤5-min expiry).
