## Context

`IamAccount.dPermissions` is a JSONB snapshot of an account's effective permissions, shaped `{ all: string[], [roleId]: string[] }`. It is produced by exactly one function, `iamCreatePermissionsFromRoles(roles)` (`backend/src/@app/iam/shared/functions/iam-create-permissions-from-roles.function.ts`), which expects each `IamRole` to carry its `permissions` relation. Authorization at runtime reads `user.dPermissions.all` in `AuthorizationPermissionsGuard` — never the live roles → permissions graph — so the snapshot IS the authorization source of truth at request time.

Today `dPermissions` is written in three places only:
- `IamCreateAccountHandler` (on create, from `payload.roleIds`).
- `IamUpdateAccountByIdHandler` (on update, only when `payload.roleIds` is present — see lines 102-113: it loads roles with `include: [{ association: 'permissions' }]`, calls `iamCreatePermissionsFromRoles`, and writes via `Obj.diff`).
- `iam-bootstrap.seeder.ts` (admin only).

None of these fire when a role's permission *content* changes. So a permission added to or removed from a role never reaches accounts that hold that role — their snapshot is stale until an unrelated account write happens.

Token issuance is the choke point we exploit. All three grant services already load the account via the cross-BC `IAccountLoader` port at a single, well-defined step:
- `OAuthCreateTokenPasswordService.main` step 3 (`accountLoader.loadById(verified.accountId)`).
- `OAuthCreateTokenAuthorizationCodeService.main` step 7 (`accountLoader.loadById(authCode.accountId)`).
- `OAuthCreateTokenRefreshService.main` step 5 (`accountLoader.loadById(accountId)`).

The port is defined in `@aurora/modules/authentication/domain/ports/account-loader.port.ts` and implemented by `IamAccountLoaderAdapter` at `@bridges/iam/account/adapters/iam-account-loader.adapter.ts`. The adapter currently loads `include: [{ association: 'user' }, { association: 'roles' }, { association: 'tenants' }]` — note the `roles` include is **shallow**: it does NOT pull `roles.permissions`. The adapter maps `dPermissions` straight from the DB row; it does not recompute.

A per-request guard cache (`jwt-account:<id>`, `CACHE_TTL_MS = 300_000` = 5 min) sits in front of `loadById` in both `local-provider.adapter.ts` and `aurora-hub-consumer.adapter.ts`. Each authenticated request hits the cache, not the loader, so the loader is NOT a per-request hot path — but token issuance (login/refresh) bypasses the cache and calls the loader directly.

**Constraints**: this is Solution mode (HR-MODES-001). Reuse the existing compute function and the existing `Obj.diff` pattern; do not introduce event infrastructure. Honor the cross-BC port/adapter boundary (HR-PORTS-001, HR-BRIDGES-001): the recompute is IAM logic and must stay in IAM's slice; o-auth only flips a flag through the port.

## Goals / Non-Goals

**Goals:**
- Refresh `dPermissions` from the account's current roles → permissions at every token issuance (all three grants), closing the staleness window from "indefinite" to "≤5 min" (the guard cache TTL).
- Keep the recompute opt-in so it fires ONLY at token issuance, never on the per-request guard cache-miss path.
- Persist only when the snapshot actually changed (`Obj.diff`), avoiding a pointless `UPDATE` on every login/refresh.
- Never let the denormalization block a login: a recompute failure falls back to the stored snapshot.
- Make `blueprint/iam/account.aurora.yaml`'s `dPermissions` description tell the truth about its real refresh contract.

**Non-Goals:**
- Event-driven cascade that recomputes `dPermissions` for all affected accounts the instant a role's permissions change (exploration option 2). Explicitly deferred.
- Invalidating the `jwt-account:<id>` cache on recompute. Left to natural ≤5-min expiry.
- Any change to OAuth grant semantics, token response shapes, JWT claims, or the BR-OAUTH-AUTHCODE-* invariants.
- Recomputing `dApplicationCodes` or `dTenants` at issuance — out of scope; only `dPermissions` is addressed.

## Decisions

### D1 — WHERE the recompute lives: opt-in option on the existing `IAccountLoader` port, implemented in `IamAccountLoaderAdapter`

The recompute happens inside `IamAccountLoaderAdapter.loadById`, gated by a new optional argument on the port: `loadById(accountId, options?: { refreshPermissions?: boolean })`. When `refreshPermissions` is `true`, the adapter loads roles WITH their permissions, recomputes, persists-if-changed, and returns the freshened account. When the flag is absent/`false`, behavior is unchanged (today's shallow load).

**Why this over the alternatives:**
- **(a) Inline in each of the three grant services** — rejected. It would duplicate the recompute three times, and worse, it would force o-auth to import IAM's roles-with-permissions read + the compute function + the account-update service, dragging IAM domain logic into o-auth and violating the cross-BC boundary (HR-BRIDGES-001 / HR-PORTS-001). The roles → permissions computation is IAM's vocabulary, not o-auth's.
- **(b) Opt-in option on the loader, adapter-side (CHOSEN)** — the adapter already lives in IAM's outward-facing slice (`@bridges/iam/account/adapters/`), already injects `IamFindAccountService`, and is the single point all three grants funnel through. Adding the recompute here means zero duplication and the IAM logic stays in IAM. The explicit `refreshPermissions` flag is what keeps the per-request guard cache-miss path (which also calls `loadById`, with no flag) free of the recompute cost — only token issuance opts in.
- **(c) A dedicated function/service the three services call** — rejected. It still needs to be wired cross-BC behind a port (otherwise o-auth imports IAM), which collapses back into (b) with an extra indirection. No benefit over extending the loader the grants already use.

This honors **HR-PORTS-001** (cross-layer `@aurora ↔ @app` dependency resolved by the port + adapter) and **HR-BRIDGES-001** (IAM logic stays in `@bridges/iam/...`; o-auth gains no IAM import — it only passes a boolean through the port method it already calls).

**Adapter implementation shape** (mirrors the proven `IamUpdateAccountByIdHandler` recompute, lines 102-113):
1. Load the account. To get roles WITH permissions, deepen the existing `roles` include for the refresh path: `{ association: 'roles', include: [{ association: 'permissions' }] }`. (Keep the shallow include for the non-refresh path, or always deepen and accept one extra join — see D-include below.)
2. `const recomputed = iamCreatePermissionsFromRoles(account.roles ?? [])`.
3. Compare against the stored `account.dPermissions` (see D2).
4. If changed, persist via `IamUpdateAccountByIdService.main({ id, dPermissions: recomputed }, ...)` (the same service `IamUpdateAccountByIdHandler` uses).
5. Map and return the `AuthenticatedAccount` reflecting the recomputed value.

The adapter will inject `IamUpdateAccountByIdService` in addition to its current `IamFindAccountService`. Both are intra-IAM (the adapter is IAM's slice), so this is plain DI, not a new cross-BC import.

**D-include (sub-decision):** deepen the roles include ONLY on the refresh path to avoid loading every role's permissions on the non-refresh `loadById` (used by the guard cache-miss). The adapter branches the `include` array on `options?.refreshPermissions`.

### D2 — Write-only-if-changed via deep comparison

After recomputing, compare the new snapshot to the stored one and skip the `UPDATE` when equal. Use the same `Obj.diff` helper the update handler already relies on (`@aurorajs.dev/core-back`), or a direct deep-equal on the two `{ all, [roleId] }` objects. A login/refresh on an account whose roles/permissions are unchanged (the common case) must NOT issue a write — token issuance is frequent and a no-op `UPDATE` per login is wasteful and audit-noisy.

Rationale: identical to the update handler's `Obj.diff(enrichedPayload, existing)` pattern — proven, in-house, no new dependency.

### D3 — Failure semantics: availability over freshness (log + proceed with stored snapshot)

If the recompute fails at any step (roles-with-permissions read throws, compute throws, persist throws), the adapter logs the failure and returns the account with its **stored** `dPermissions`. Token issuance MUST NOT fail because the denormalization could not be refreshed.

**Why:** a login or token refresh blocked by a denormalization-maintenance error is a self-inflicted outage. The stored snapshot is already the system's normal authorization source between refreshes; degrading to it for one issuance is strictly better than denying the user a token. The freshness guarantee is best-effort by design; correctness of *authorization* still holds against whatever snapshot is current, and the next successful issuance re-converges. This is the recommended posture and matches the grants' existing "availability-leaning" comments (e.g. retention job cleans orphans rather than transactions blocking issuance).

The recompute is layered AFTER the existing `if (!account) throw new InvalidGrantError()` checks in each grant, so a genuinely missing/invalid account still fails correctly — only the *recompute* is fail-soft, never the load itself.

### D4 — Guard cache: no explicit invalidation; rely on natural ≤5-min expiry

The `jwt-account:<id>` cache (5-min TTL) is NOT invalidated when the adapter persists a new snapshot. After a token issuance recompute, an already-authenticated session may keep reading a cached (now-older) `AuthenticatedAccount` for up to the remaining TTL.

**Why not invalidate:** invalidation would require the adapter (or a new collaborator) to reach into the cache manager that lives in the authentication strategy adapters — adding coupling and a cache dependency to IAM's loader for a ≤5-min residual window. The window is bounded and small; the next cache-miss reloads via the loader anyway. Document the residual window rather than engineer it away. (Recorded as a non-goal in the proposal.)

### D5 — Non-goal recorded: event-driven cascade on role mutations

The "correct in real time" solution is to recompute affected accounts the moment a role's permissions change (exploration option 2: an event handler on role-permission mutation). That is deliberately out of scope. It needs new event wiring and a fan-out over potentially many accounts — a larger, Framework-mode-shaped change. This proposal's token-issuance recompute is the Solution-mode, shortest-correct-path increment; the event cascade can supersede it later without rework (it would simply make the issuance recompute almost always a no-op).

### D6 — YAML description fix (HR-CODEGEN-001 COMPLY)

`blueprint/iam/account.aurora.yaml`'s `dPermissions` description currently asserts "Automatically recalculated when roles or role permissions change" — false. Rewrite to: recalculated on account create, on account update with `roleIds`, and on every token issuance (login and renewal). The YAML is the source of truth; the next `catalyst generate` reconciles the regenerated field-schema/model comment via `.origin`. This is a `description`-only, non-behavioral edit — no logic is encoded in a generated file by hand, and no shadow module is created.

### Test strategy and runner

Runner: `pnpm --filter aurora-catalyst-back test` (backend workspace). Scope each run to the file under test (`--filter` plus the spec path), not the whole suite.

TDD is mandatory for this Medium change (hand-written logic in the adapter + the three grant services). Write the failing test first, see it red, then implement.

- **Adapter (`iam-account-loader.adapter.spec.ts`)** — the core logic, fully unit-testable (no `@Auth` decorator, so no ESM limitation):
  - `refreshPermissions: true` and roles changed → recomputes, persists once, returns freshened snapshot.
  - `refreshPermissions: true` and roles unchanged → recomputes, does NOT call the update service (write-only-if-changed, D2).
  - `refreshPermissions: true` and the recompute/persist throws → returns the account with the STORED snapshot, does not rethrow (D3 fail-soft). Assert the test would FAIL if the catch were removed (not tautological).
  - `refreshPermissions` absent/false → no roles-with-permissions deep include, no recompute, no write (parity with today).
  - Mock `IamFindAccountService` and `IamUpdateAccountByIdService` with object literals; assert `iamCreatePermissionsFromRoles` is exercised against roles carrying `permissions`.
- **Grant services** — assert each calls `accountLoader.loadById(<id>, { refreshPermissions: true })`. Mock the `IAccountLoader` port directly (per the cross-BC-ports testing pattern). Note the Jest+`@Auth` ESM limitation does NOT apply here — these are plain services, not `@Auth`-decorated transports.
- **YAML description** — non-behavioral; no test.

## Risks / Trade-offs

- **[Stale window persists up to 5 min after a fresh issuance]** → Accepted and documented (D4). The guard cache serves the pre-recompute snapshot until TTL expiry. Mitigation is the bounded TTL itself; full real-time freshness is the deferred event cascade (D5).
- **[Extra DB join on the refresh path]** → The refresh `loadById` now eager-loads `roles.permissions`. Mitigation: this fires only at token issuance (login/refresh), not per request (the guard cache absorbs request traffic), and only the refresh branch deepens the include (D-include). Issuance is comparatively rare and already does multiple writes.
- **[A no-op write on every login if write-only-if-changed is wrong]** → Mitigation: D2's deep compare, covered by the "roles unchanged → no write" unit test that must fail if the diff guard is removed.
- **[Recompute silently swallowing a real bug]** → The fail-soft catch (D3) could mask a persistent recompute defect (snapshot never updates, no login ever fails). Mitigation: log at the failure site so the swallowed error is observable; the "changed → persists once" test guards the happy path against silent no-op.
- **[`Obj.diff` shape sensitivity on JSONB]** → `dPermissions` is `{ all, [roleId] }`; key ordering or array ordering differences could produce false "changed" diffs. Mitigation: rely on `iamCreatePermissionsFromRoles`'s deterministic construction (it builds `all` in first-seen order) and compare consistently; the "unchanged → no write" test pins this. If `Obj.diff` proves order-sensitive in practice, fall back to a normalized deep-equal — decided at apply time against the real helper behavior.

## Open Questions

- Should the refresh path deepen the include conditionally (D-include, only when `refreshPermissions`) or always (simpler code, one extra join on the guard cache-miss path)? Leaning conditional to keep the hot-ish cache-miss path cheap; confirm at apply time by checking how often the non-refresh `loadById` runs in practice.
- Confirm `Obj.diff` treats two structurally-equal `{ all, [roleId] }` objects as no-change (no false positives from key/array ordering) against the real helper; if not, use a normalized deep-equal instead (noted in Risks).
