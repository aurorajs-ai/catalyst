## Why

The backend already enforces permissions: every protected endpoint runs `@Auth('<perm>')`, and
`AuthorizationPermissionsGuard` intersects the required permissions against the account's
`dPermissions.all`, returning 403 on a mismatch. The frontend does NOT mirror this. The sidebar
renders every menu entry statically and the router lets any authenticated user navigate into
screens they cannot use — they only discover the wall when an endpoint answers 403. The result is a
poor authorization UX: dead menu items and screens that load just to fail.

This change builds the reusable platform infrastructure (in `@aurora`) so the frontend can hide what
the session cannot use and block routes the session cannot reach. This is a **UX / defense-in-depth
layer, NOT a security boundary** — the server-side `@Auth` enforcement already exists and remains the
real boundary. The frontend layer reflects the same permission convention (`dPermissions.all`)
client-side so the menu and the routes match what the backend would allow. The HUB is the first
consumer; tagging the rest of the navigation (iam, o-auth) is an explicit follow-up.

## What Changes

- **Session surface gains permissions.** The `CurrentAccountService` port (in `@aurora`) is extended
  with a `permissions: Signal<string[]>` projection and a `hasPermission(permission: string): boolean`
  helper. Both concrete adapters implement the extended contract: the IAM adapter feeds permissions
  from `iamMeAccount.dPermissions.all`; the `@aurora` anonymous adapter (no-IAM scaffold) returns an
  empty permission set. The IAM adapter's `meAccountQuery` selection adds `dPermissions` (the field is
  already exposed on the GraphQL `IamAccount` type — no backend GraphQL change needed).
- **Permission readiness signal.** The port exposes whether the permissions have resolved
  (`permissionsLoaded: Signal<boolean>`), so the sidebar and the guard can wait for the async load
  instead of acting on an empty set during the post-login window (avoids a flash-of-forbidden-items
  and a premature guard rejection).
- **NavItem / NavSubItem gain optional `permission`.** A new optional `permission?: string` on both
  interfaces. Items WITHOUT a `permission` stay always-visible (backwards compatible for iam/o-auth
  until the follow-up). A group (`NavItem` with `items`) is visible only when the session holds the
  group's own `permission` AND at least one of its children survives its own permission filter; a
  group whose children are all filtered out is hidden even if the group permission is held.
- **Sidebar filters by permission.** The sidebar (via `app-sidebar` / `nav-main` data) renders only
  the permitted entries, recomputed reactively from the session permission signal, and only after the
  permissions have resolved.
- **Reusable permission guard.** A functional `permissionGuard(permission: string)` factory
  (`CanActivate` / `CanMatch`) added to `@aurora` next to `authenticationGuard`. It awaits the
  permission load, then allows or redirects on denial. Redirect target: the default landing route
  (no 403 page exists in the scaffold today — documented in design).
- **HUB as first consumer.** `hub.navigation.ts` group gets `permission: 'hub.access'`, the Dashboard
  child `hub.dashboard.access`, the Apps child `hub.app.get`. `hub.routes.ts` guards: the `dashboard`
  route with `hub.dashboard.access`, the `app` list/detail routes with `hub.app.get`. Both files carry
  the `@aurora-catalyst-generated` header and are edited in place (HR-CODEGEN-001).
- **Seed**: `hub.access` ALREADY exists in `hub.seed.ts` (id `fd54cd41-fb1c-493b-ad25-339fa2528963`,
  `roleIds: []`). No new permission row is added; this change relies on the existing row. The seed
  file is touched only if a role assignment is later wanted — out of scope here.

## Capabilities

### New Capabilities

- `permission-gated-navigation`: the frontend authorization UX layer — `permission?` metadata on
  nav items, permission-aware sidebar filtering (including group-level gating), and the reusable
  `permissionGuard` route protection in `@aurora`, plus the HUB consumer wiring. Covers the
  async-readiness timing contract (render/guard only after permissions resolve) and the redirect
  target on denial.

### Modified Capabilities

- `frontend-current-user-display`: the `CurrentAccountService` port contract changes — it now also
  surfaces the session's `permissions`, a `hasPermission()` helper, and a `permissionsLoaded`
  readiness signal. The IAM adapter, the `@aurora` anonymous adapter, and the `iamMeAccount` query
  selection change accordingly. (Requirement-level change to the session surface, hence a delta.)

## Business rules affected

- **BR-HUB-APP-004** (`hub/app`) — `mantiene`. The rule defines that the dashboard read endpoints and
  the user-preference endpoints require `hub.dashboard.access` server-side. This change REINFORCES it
  frontend-side: the Dashboard nav item and route are gated by the same `hub.dashboard.access`, so the
  menu/route reflect the rule the backend already enforces. The rule's statement and exhaustive cases
  are NOT modified — server enforcement stays the source of truth; the frontend mirrors it.

### Nuevas

None. The "menu and routes mirror backend permissions" principle is an **implementation detail of a
UX layer**, not a domain invariant: it changes no business outcome (a user with `hub.app.get` revoked
still gets a 403 from the server regardless of whether the menu hid the item). It is documented as a
spec requirement in `permission-gated-navigation`, not as a business rule. Promoting it to a BR would
create a zombie rule (no aggregate behavior to anchor it to) and duplicate BR-HUB-APP-004's intent.

## Harness rules applicable

- **HR-PORTS-001** (`frontend/src/@aurora/**`, `blocking`) — **COMPLY**. The permission surface is
  added to the existing `CurrentAccountService` PORT in `@aurora` (IAM-free abstraction); the
  IAM-coupled population (`iamMeAccount.dPermissions`) stays in the app-side `CurrentAccountIamAdapter`.
  The `permissionGuard` lives in `@aurora` and depends only on the port, never on `@app`/`@api`. No
  IAM query or IAM type leaks into `@aurora`.
- **HR-CODEGEN-001** (`frontend/src/app/**`, `blocking`) — **COMPLY**. `hub.navigation.ts` and
  `hub.routes.ts` carry the `@aurora-catalyst-generated` header and are edited IN PLACE; `.origin`
  reconciles on the next regen. No shadow/parallel module is created to avoid touching them.
- **HR-MODES-001** (`frontend/src/app/**`, `informational`) — **COMPLY**. We are in Framework mode by
  design: the deliverable is reusable `@aurora` infrastructure (port extension + guard + nav metadata)
  generalized for future consumers, with the HUB as the first consumer. (Framework-mode observation,
  not a rule action: the CLI's `*.navigation.ts` / `*.routes.ts` templates could emit `permission`
  metadata and route guards in the future — flagged for the `aurora-catalyst-cli` backlog so the next
  regen does not silently drop the hand-added gating.)
- **HR-BARRELS-001** (`frontend/src/@aurora/**`, `frontend/src/app/domains/admin/bounded-contexts/**`,
  `informational`) — **COMPLY**. The new `permissionGuard` and the extended port are exported through
  the `@aurora` authentication module barrel; consumers import via `@aurora`, not via deep paths.

## Impact

- **Frontend `@aurora` (Framework, owned infra):**
  - `frontend/src/@aurora/modules/authentication/shared/current-account.service.ts` — extend port with
    `permissions`, `hasPermission()`, `permissionsLoaded`.
  - `frontend/src/@aurora/modules/authentication/shared/adapters/anonymous-current-account.adapter.ts`
    — implement the extended contract (empty permission set, `permissionsLoaded` resolves true with no
    query).
  - `frontend/src/@aurora/modules/authentication/guards/` — new `permission.guard.ts`
    (`permissionGuard(permission)` factory).
  - `frontend/src/@aurora/modules/authentication/index.ts` — export the new guard.
- **Frontend app (HUB consumer + IAM adapter):**
  - `frontend/src/app/domains/admin/bounded-contexts/iam/account/data-access/current-account.adapter.ts`
    — feed `permissions` from `dPermissions.all`, flip `permissionsLoaded`.
  - `frontend/src/app/domains/admin/bounded-contexts/iam/account/data-access/account.graphql.ts` —
    add `dPermissions` to the `meAccountQuery` selection.
  - `frontend/src/app/domains/admin/layout/sidebar/types.ts` — add `permission?` to `NavItem` /
    `NavSubItem`.
  - `frontend/src/app/domains/admin/layout/sidebar/app-sidebar.ts` (+ `nav-main.ts` as needed) —
    permission-aware, readiness-gated filtering.
  - `frontend/src/app/domains/admin/bounded-contexts/hub/hub.navigation.ts` — `permission` on group +
    children.
  - `frontend/src/app/domains/admin/bounded-contexts/hub/hub.routes.ts` — `permissionGuard` on routes.
- **Backend:** none required. `dPermissions` is already exposed on the GraphQL `IamAccount` type and
  `hub.access` already exists in `hub.seed.ts`.
- **Out of scope (follow-up):** tagging iam / o-auth nav items and routes with permissions; emitting
  `permission` metadata and guards from the CLI templates.
- **Quality gates:** TDD mandatory on the guard, the group/item filtering logic, and the port/adapter
  permission surface (`pnpm --filter aurora-front test`). Verification gate after implementation (see
  design weight classification).
