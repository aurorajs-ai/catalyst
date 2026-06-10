## Context

The backend enforces permissions today: `@Auth('<perm>')` on every protected resolver/controller,
and `AuthorizationPermissionsGuard` intersects the required set against `user.dPermissions.all`
(a denormalized `string[]` on `IamAccount`), throwing 403 on a miss. The frontend has no equivalent:

- `frontend/src/@aurora/modules/authentication/shared/current-account.service.ts` — the
  `CurrentAccountService` PORT exposes only `displayName` and `email` signals plus `load()`. The
  IAM-coupled adapter (`current-account.adapter.ts`) runs `iamMeAccount`; the `@aurora` anonymous
  adapter backs the no-IAM scaffold. The `meAccountQuery` selection does NOT request `dPermissions`.
- `frontend/src/app/domains/admin/layout/sidebar/types.ts` — `NavItem` / `NavSubItem` have no
  permission metadata. The sidebar (`app-sidebar.ts` → `nav-main.ts`) renders `navigation-data.ts`
  statically.
- `frontend/src/@aurora/modules/authentication/guards/` — only `authentication.guard.ts` exists
  (delegates to a strategy-selected adapter guard). There is NO permission/authorization guard.
- Permissions load ASYNC after login: `provideAuthenticatedInitializer(() => inject(CurrentAccountService).load())`
  fires the me-query on each `false → true` edge of `TokenStore.authenticated()` (sign-in and
  deep-link/refresh into an authenticated URL).

Verified ground truth that corrects common assumptions:

- `dPermissions: JSON!` is ALREADY exposed on the GraphQL `IamAccount` type
  (`backend/src/@api/iam/account/graphql/iam-account.graphql:57`). No backend GraphQL change is
  needed — only the frontend `meAccountQuery` selection adds the field.
- `hub.access` ALREADY exists in `hub.seed.ts` (id `fd54cd41-fb1c-493b-ad25-339fa2528963`,
  `roleIds: []`). No new permission row is seeded.
- No 403 / forbidden / error page exists anywhere in `frontend/src/app`. The only "landing" is the
  admin root redirect to `hub/dashboard` (`domains/admin/routes.ts:15`) and the app root redirect to
  `dashboard` (`app.routes.ts:14`).

## Goals / Non-Goals

**Goals:**

- Extend the session surface (`@aurora` port) with permission data, populated by the IAM adapter from
  `dPermissions.all`, leaving `@aurora` IAM-free (HR-PORTS-001).
- Hide sidebar entries (items AND groups) the session cannot use, recomputed reactively and only after
  permissions resolve.
- Provide a reusable `permissionGuard(permission)` factory in `@aurora` that awaits the async load and
  redirects on denial.
- Wire the HUB as the first consumer (nav + routes), editing the generated files in place.

**Non-Goals:**

- This is NOT a security boundary. The server-side `@Auth` enforcement is unchanged and remains the
  real boundary; this layer is UX / defense-in-depth. The change widens NO permission and touches no
  backend authorization logic — hence no security review is required.
- Tagging iam / o-auth nav items and routes with permissions (explicit follow-up).
- Emitting `permission` metadata and route guards from the `aurora-catalyst-cli` templates (Framework
  backlog item, flagged below).
- Role-to-permission assignment / seeding (`roleIds` stays as-is).

## Decisions

### D1 — Extend `CurrentAccountService` in place (not a sibling port)

The session surface already lives in `CurrentAccountService`, both adapters already implement it, and
the authenticated-initializer already drives its `load()`. Adding a second port for permissions would
fragment "the current session" across two abstractions and require a second initializer wiring. The
port's JSDoc explicitly frames it as "the current authenticated account for the shell" — permissions
are part of that account (`dPermissions.all`). So we EXTEND it.

Extended port shape (the exact contract design):

```typescript
export abstract class CurrentAccountService {
  abstract readonly displayName: Signal<string>;
  abstract readonly email: Signal<string>;
  /** Flattened permission strings the session holds (mirrors backend `dPermissions.all`). Empty until load resolves. */
  abstract readonly permissions: Signal<readonly string[]>;
  /** True once `load()` has settled (success OR best-effort failure). Lets consumers wait out the async window. */
  abstract readonly permissionsLoaded: Signal<boolean>;
  /** Pure derivation over `permissions()`. Returns false while not loaded or when the permission is absent. */
  abstract hasPermission(permission: string): boolean;
  abstract load(): void;
}
```

Rationale for each member:

- `permissions: Signal<readonly string[]>` — `readonly` because consumers must not mutate the session
  set; `string[]` mirrors `dPermissions.all` exactly (no client-side reshaping — same convention the
  backend guard reads, per `catalyst-nestjs-primitives`).
- `permissionsLoaded: Signal<boolean>` — the readiness gate (see D4). Distinguishes "no permissions
  yet (loading)" from "loaded and genuinely empty". Without it, the sidebar/guard cannot tell a
  mid-load empty set from a real empty set.
- `hasPermission(permission)` — a method, not a computed-per-permission, because the set of checked
  permissions is open-ended (any nav item / route can ask). It is a pure read over `permissions()`;
  callers wrap it in their own `computed()` for reactivity. Returns `false` while `!permissionsLoaded()`
  so a premature check never grants access.

**Alternative considered — sibling `SessionPermissionsService` port.** Rejected: duplicates the
load lifecycle, the DI wiring, and the anonymous-adapter default; splits one concept (the session)
across two ports for no isolation benefit. HR-PORTS-001 is satisfied either way; cohesion wins.

### D2 — Adapter population; `@aurora` stays IAM-free (HR-PORTS-001 COMPLY)

The IAM adapter (`current-account.adapter.ts`, app-side) feeds the new signals. The `meAccountQuery`
selection adds `dPermissions`; the adapter reads `iamMeAccount.dPermissions.all` into the
`permissions` signal and flips `permissionsLoaded` on settle:

```typescript
load(): void {
  this.apollo
    .query<{ iamMeAccount: IamAccount }>({ query: meAccountQuery })
    .pipe(catchError(() => of(null)))
    .subscribe((result) => {
      const account = result?.data?.iamMeAccount ?? null;
      this.account.set(account);
      this.permissionsSig.set(account?.dPermissions?.all ?? []);
      this.permissionsLoadedSig.set(true); // settled, success or best-effort failure
    });
}
```

`dPermissions` is typed `Scalars['JSON']['output']` (i.e. `any`) on the frontend `IamAccount`; the
adapter narrows `dPermissions.all` to `string[]` with a localized guard (NOT a double cast — HR-ACL-001
COMPLY: no `as unknown as`; the canonical `@api/graphql`-derived `IamAccount` type stays the source).

The `@aurora` anonymous adapter (`anonymous-current-account.adapter.ts`) implements the same contract:
`permissions = signal([])`, and `permissionsLoaded` resolves `true` immediately (no query to await), so
a no-IAM scaffold never hangs the readiness gate. This keeps `@aurora` free of any IAM import — the
permission concept (a `string[]`) is domain-neutral; only the POPULATION (`dPermissions.all`) is
IAM-coupled and lives in the app adapter.

### D3 — `permissionGuard` lives in `@aurora`; redirect target = default landing

A functional factory next to `authentication.guard.ts`:

```typescript
export const permissionGuard = (permission: string): CanActivateFn | CanMatchFn => (/* ... */) => {
  const account = inject(CurrentAccountService);
  const router = inject(Router);
  // await readiness (D4), then:
  return account.hasPermission(permission) ? true : router.parseUrl('/'); // default landing
};
```

- Depends ONLY on the `CurrentAccountService` port and `Router` — no `@app`/`@api`/IAM import
  (HR-PORTS-001 COMPLY). It is generic infra: any consumer passes its own permission string.
- **Redirect target on denial = the application landing route (`/`)**, which already redirects to
  `hub/dashboard`. Rationale: no 403 page exists in the scaffold today; inventing one is out of scope
  and would be Framework scope-creep beyond the briefing. Redirecting to the landing is the simplest
  correct behavior and is consistent with how `authenticationPasswordGuard` redirects (to `/auth/sign-in`)
  rather than rendering an error component. **Open question O1** flags a future 403 page as the cleaner
  long-term target.
- `CanActivate` AND `CanMatch` are both viable; the design exposes the factory so the consumer chooses.
  Default usage on hub routes is `canActivate` (the route still exists, the user is just bounced),
  matching the existing `authenticationGuard` usage at the layout level.

### D4 — Async timing: gate on `permissionsLoaded`, never act on a half-loaded set

Permissions arrive async via the authenticated-initializer's me-query. Two failure modes if we ignore
readiness: (a) the sidebar briefly renders with an empty permission set → flash-of-forbidden-items
hidden, then everything pops in (jarring) or worse, everything hidden then shown; (b) the guard
rejects a legitimate navigation that fires before the me-query settles.

Decision:

- **Sidebar**: derive the visible nav with a `computed()` over both the translated items AND
  `currentAccount.permissionsLoaded()` + `currentAccount.permissions()`. While `!permissionsLoaded()`,
  render nothing permission-dependent (a neutral/skeleton state), consistent with the existing
  "graceful state before the user loads" requirement in `frontend-current-user-display`. Once loaded,
  the `computed()` recomputes and shows exactly the permitted entries. Items WITHOUT a `permission`
  render regardless (backwards compatible).
- **Guard**: await `permissionsLoaded` before deciding. Implementation reads `permissionsLoaded()` as a
  signal and, if false, defers via `toObservable(...)`/`filter(loaded => loaded)`/`take(1)` (or
  equivalent) so the guard resolves only after the load settles, then checks `hasPermission`. This
  reuses the same readiness signal the sidebar uses — single source of truth for "are permissions
  known yet".

The authenticated-initializer already runs `load()` on both sign-in and deep-link/refresh, so by the
time a guarded route resolves on a fresh load, `load()` is in flight and the guard's await covers the
window. No new initializer is added.

### D5 — Group-level gating semantics (the precise rule)

A group is a `NavItem` with `items`. Its visibility:

```
groupVisible(group) =
  hasPermission(group.permission ?? ALWAYS) AND visibleChildren(group).length > 0
```

- If `group.permission` is set, the session must hold it.
- `visibleChildren` = children that pass their OWN permission filter (a child with no `permission` is
  always visible; a child with one is visible only if held).
- A group whose every child is filtered out is HIDDEN even when the group permission is held — an
  empty group is noise, never shown. This is the user's explicit decision (explicit BC-level permission
  for the group, AND non-empty permitted children).

For the HUB: group `hub.access`; Dashboard child `hub.dashboard.access`; Apps child `hub.app.get`. A
user with `hub.access` + `hub.dashboard.access` but not `hub.app.get` sees the Hub group with only
Dashboard. A user with `hub.access` but neither child permission sees NO Hub group.

### D6 — Generated-file edits in place (HR-CODEGEN-001 COMPLY) + CLI backlog flag

`hub.navigation.ts` and `hub.routes.ts` carry `@aurora-catalyst-generated`. They are edited IN PLACE;
`.origin` reconciles on the next regen. No shadow module. Framework-mode observation (NOT a rule
action): the CLI's `*.navigation.ts` / `*.routes.ts` templates do not emit `permission` metadata or
route guards, so the next `catalyst generate --force` would drop the hand-added gating on a conflict.
Flagged for the `aurora-catalyst-cli` backlog: teach the navigation/routes `.eta` templates to emit
`permission` from the schema. Tracked here so the regen reconciliation is not a surprise.

### D7 — Weight classification: MEDIUM → `/code-review` gate

Per the triage signals: the change stays WITHIN the established architecture (the documented port +
adapter pattern, the existing guard folder, the existing nav data flow). It writes custom code on top
of the standard shape but introduces NO new flow/transport, NO cross-BC wiring, NO new aggregate, NO
backend authorization change. The novel surface is one guard factory, one filtering `computed`, and a
port extension — non-trivial but bounded and pattern-following. That is **Medium**, not Complex.

- **TDD MANDATORY** on the hand-written logic — runner `pnpm --filter aurora-front test`, scoped to the
  files under test (NOT the whole suite). Test-first sequencing in tasks:
  - `permissionGuard` — allow when held, redirect (to `/`) when not, and AWAIT readiness (a guard that
    decides before `permissionsLoaded` is the bug to catch). Note: per project memory, unit-testing
    `@Auth`-decorated classes is a backend ESM concern — irrelevant here; this is a pure Angular
    functional guard, testable with `TestBed` + a fake `CurrentAccountService`.
  - Group/item filtering — table-driven over the D5 semantics, including the "group held but no visible
    children → hidden" case and the "no permission → always visible" backwards-compat case.
  - Port/adapter permission surface — IAM adapter maps `dPermissions.all` and flips
    `permissionsLoaded`; anonymous adapter returns empty + loaded.
  - Tests MUST be non-tautological: each must FAIL if the gating logic is inverted/removed (the review
    judges test quality, not just presence).
- **Verification gate**: `/code-review` over the diff (one pass), fixing confirmed findings. NOT a
  security review (no backend auth change, widening nothing). NOT judgment-day (Medium, not Complex).

## Risks / Trade-offs

- [Client filtering is bypassable — a user can edit the bundle or hit the API directly] → Accepted by
  design. This is UX/defense-in-depth, NOT the boundary. The server `@Auth` returns 403 regardless.
  Documented in the proposal's Why and in Non-Goals.
- [Permission set drifts from backend after a role change mid-session] → The session permission set is a
  snapshot from the last `load()`. A mid-session grant/revoke is not reflected until the next
  authenticated-initializer fire (next sign-in / refresh). Acceptable: the backend still enforces live;
  the worst case is a stale menu, not a security hole. Out of scope to add live permission refresh.
- [Next `catalyst generate --force` drops the hand-added hub gating] → D6 flags the CLI backlog item;
  `.origin` reconciliation surfaces the conflict rather than silently losing it (HR-CODEGEN-001).
- [Readiness gate hides the whole permission-dependent menu during the async window] → Mitigated by the
  existing graceful-state pattern (neutral/skeleton) and by the fact that `load()` is already in flight
  from the authenticated-initializer before routes resolve; the window is short.
- [`hasPermission` returning false while `!permissionsLoaded` could deny a legitimate guard if the await
  is omitted] → The guard MUST await readiness (D4); the TDD test for "awaits readiness" exists
  precisely to catch a regression here.

## Open Questions

- **O1** — Redirect target on denial is the landing route (`/`) for now (no 403 page exists). Should a
  dedicated 403 / "no access" page be introduced later as the cleaner target? Deferred as a follow-up;
  the guard factory's redirect is the only place to change when it lands.
- **O2** — Should `permissions` later support a live refresh (e.g. on a role-change event) instead of a
  per-login snapshot? Out of scope now; noted for a future change if stale-menu friction is reported.
