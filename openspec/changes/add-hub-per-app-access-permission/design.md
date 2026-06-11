## Context

The HUB access model has two levels:

- **Level 1 (shipped)**: `hub.dashboard.access` gates the dashboard as a whole. Any account holding
  it can reach `hubGetApps` and sees every active app. Codified by **BR-HUB-APP-004**.
- **Level 2 (this change)**: each registered satellite app enters the central platform's permission
  namespace as a first-class **bounded context** and gets its OWN dynamic IAM permission. The
  dashboard shows a user only the apps whose per-app permission their roles grant.

The permission is `<code>.access` — the SAME shape the platform convention emits for any bounded
context. `hub.access` gates the HUB section; analogously `facturacion.access` gates the `facturacion`
satellite. The app's `code` becomes the `name` of a new `IamBoundedContext`, and `<code>.access`
hangs off THAT bounded context.

Current state on disk that this design builds on (all verified):

- **Registration transaction** (`HubCreateAppHandler.main`, design D3 of `add-hub-oauth-provisioning`):
  opens `sequelize.transaction(async (t) => …)` and threads `t` as `repositoryOptions.transaction`
  through the cross-BC `IOAuthApplicationProvisioner` port. Today it performs FOUR writes (`HubApp`
  + `OAuthApplication` + `OAuthClient` + pivot). **BR-HUB-APP-001**.
- **Deprovisioning transaction** (`HubDeleteAppByIdHandler.main`, design D6 of
  `add-hub-app-deprovisioning`): reads the app pre-TX (NotFound short-circuit), then opens a
  transaction and threads `t` through `provisioner.deprovision(...)` then `deleteByIdService`.
  **BR-HUB-APP-007**.
- **Dashboard read** (`HubGetAppsHandler.main`): gated by `@Auth('hub.dashboard.access')`,
  include-sanitized (strips `include` to prevent `OAuthApplication.secret` eager-load). The resolver
  passes only `@Timezone` — **it does NOT thread `@CurrentAccount` today**. The sibling handlers
  `toggle-favorite` and `my-preferences` DO receive `@CurrentAccount() currentAccount: IamAccount`.
- **Existing IAM permission bridge** (`@bridges/iam/permission/`): zero-leak write port
  `IIamPermissionSeeder.seedAll(items: SeederPermission[], options: RepositoryOptions)`. The adapter
  delegates to `IamCreatePermissionsHandler.main`, which calls `repository.insert(payload, {
  insertOptions: repositoryOptions })`. `SeederPermission = { id, name, boundedContextId, roleIds? }`.
  `RepositoryOptions = { auditing?, [key: string]: unknown }` — so a `transaction` placed in it
  travels through.
- **Existing IAM bounded-context bridge** (`@bridges/iam/bounded-context/`) — VERIFIED for this
  change, mirroring how the prior design verified the permission bridge. Zero-leak write port
  `IIamBoundedContextSeeder.seedAll(items: SeederBoundedContext[], options: RepositoryOptions)`. The
  adapter (`IamBoundedContextSeederAdapter`) delegates to `IamCreateBoundedContextsHandler.main`,
  which calls `IamCreateBoundedContextsService.main` → `repository.insert(payload, { insertOptions:
  repositoryOptions })`. `SeederBoundedContext = { id, name, root, sort, isActive }`.
  **Contract findings (the same shape as the permission bridge):**
  - It is **bulk/upsert-oriented**: `seedAll(items: SeederBoundedContext[], …)` → `repository.insert`.
    It CREATES and accepts a transaction via `RepositoryOptions` (the boot seeders pass
    `updateOnDuplicate`/`conflictAttributes`), but
  - It has **no remove** method (deprovisioning needs to delete the per-app BC row).
  - It has **no name-based lookup** (registration's collision guard + migration + deprovision all need
    to find/test a BC row by its `name`).
  - → The port must be EXTENDED with a sibling write-port surface, exactly like the permission writer
    below.
- **`iam/bounded-context` services available intra-BC for the adapter** (verified): create
  (`IamCreateBoundedContextsService`/`Handler`), find (`IamFindBoundedContextService` →
  `repository.find({ queryStatement })` — supports a where-by-name lookup), delete-by-id
  (`IamDeleteBoundedContextByIdService`).
- **Boot seeders** (`HubSeeder`, `IamSeeder`): call `boundedContextSeeder.seedAll(bcs, {
  updateOnDuplicate: [...], conflictAttributes: ['id'] })` and `permissionSeeder.seedAll(perms, {
  updateOnDuplicate: [...], conflictAttributes: ['id'] })` — UPSERT BY `id`.
- **Admin attachment precedent** (`IamBootstrapSeeder.seedPermissionRoles`): runs UNCONDITIONALLY
  every boot, attaches ALL `permission` rows to the `Administrator` role (`BOOTSTRAP_ADMIN_ROLE_ID`),
  inserting only missing `permission_role` rows.
- **No DB-level unique index on `name`** (VERIFIED, drives D-collision): neither
  `iam_bounded_context.name` nor `iam_permission.name` has a unique index — only `row_id` (and the PK
  `id`) are unique in both Sequelize models. The YAML *descriptions* say the BC name "should be
  unique", but there is NO constraint enforcing it. A colliding insert would SILENTLY create a
  duplicate, not throw. The collision guard therefore CANNOT rely on a DB constraint — it must be an
  explicit pre-write existence check.
- **IamPermission.name** has `maxLength: 128`. **IamBoundedContext.name** has `maxLength: 128`.
  **HubApp.code** has `maxLength: 64` (lowercase alphanumeric + hyphens, immutable after registration).
- **Frontend dashboard merge** (`sortAppsWithPreferences`): iterates over the `apps` list and looks
  up preferences by `app.id`. Preferences for apps not in the list are simply never read.

DEV MODE for this change: **Solution** — consume the existing architecture (the two bridges, the
transaction pattern, the `@CurrentAccount`/`dPermissions.all` convention), fix targeted to the
per-app BC + permission concern. No generator changes.

## Goals / Non-Goals

**Goals:**

- Per app, an `IamBoundedContext` row whose `name = code` and a dynamic IAM permission `<code>.access`
  tied to THAT bounded context, created when a `HubApp` is registered and removed when it is
  deprovisioned, inside the EXISTING atomic transactions.
- A namespace-collision guard: registering an app whose `code` collides with an existing
  bounded-context name or permission name fails the whole atomic registration with an operator-clear
  error.
- Auto-attach the new permission to the `Administrator` role at creation, so admins see every app
  immediately.
- Server-side visibility filter on `hubGetApps`: return only apps whose `${code}.access` is in the
  caller's `@CurrentAccount().dPermissions.all`. Admin sees all because admin holds all (no
  special-casing).
- Idempotent migration: a boot pass creates the missing per-app `IamBoundedContext` + `<code>.access`
  permission for every pre-existing `HubApp` and attaches the permission to the `Administrator` role,
  without duplicating or deleting dynamic BCs/permissions on subsequent boots.

**Non-Goals:**

- Enforcing the per-app permission in the OAuth `/authorize` flow (blocking SSO into an app the user
  cannot see). Noted FOLLOW-UP, explicitly OUT OF SCOPE. The `<code>.access` convention is chosen
  PRECISELY so that the future `/authorize` enforcement and the satellite's own IAM seed reuse the
  same permission name — that is the rationale, not a deliverable here.
- Any new admin UI for granting per-app permissions to non-admin roles — done via the EXISTING IAM
  roles/permissions UI.
- Changing the level-1 gate `hub.dashboard.access` (BR-HUB-APP-004 stays).
- Changing the `dPermissions` freshness mechanism — the shipped refresh-on-token-issuance already
  delivers a newly granted permission at next login/refresh.
- Any frontend change — the dashboard merge already drops apps absent from `hubGetApps` gracefully.
- Adding a DB-level unique index on `iam_bounded_context.name` / `iam_permission.name`. That is a
  schema change to a generated IAM aggregate, out of scope; the collision guard is enforced in
  application code instead (see D-collision).

## Decisions

### D1 — Naming convention: per-app `IamBoundedContext` (`name = code`) + permission `<code>.access`

The app enters the central platform's permission namespace as a first-class bounded context:

- A new `IamBoundedContext` row is created with `name = HubApp.code` (e.g. `facturacion`), `root =
  code`, `isActive = true`, a fresh `randomUUID()` id, `sort` after the existing BCs.
- The permission name is derived deterministically from `HubApp.code` as **`<code>.access`** (e.g.
  code `facturacion` → `facturacion.access`), tied to the NEW per-app bounded context's id (NOT the
  static `hub` BC).

Rationale:

- **Matches the platform convention**: every bounded context's gate permission is `<bc>.access`
  (`hub.access`, `iam.access`, …). Reusing that exact shape means the satellite is indistinguishable
  from any native BC in the IAM admin UI and in `dPermissions.all`. `hub.app.<code>.access` (the
  prior, rejected naming) was hub-prefixed and hung off the hub BC — it did NOT match the platform
  convention and could not be reused by `/authorize` or the satellite's own seed.
- **Deterministic from the HubApp**: `code` is unique (DB unique index on OAuthApplication/HubApp),
  immutable after registration, and constrained to lowercase alphanumeric + hyphens, so the derived
  BC name and permission name are stable, human-readable identifiers.
- **Length-safe**: `code` (≤64) for the BC name (≤128); `code` (≤64) + `.access` (7) = ≤71 chars for
  the permission name, well under both `maxLength: 128`.

Alternatives considered: keying the permission off `applicationId` (UUID) — rejected: opaque, not
human-readable in the IAM admin UI. Keeping the prior `hub.app.<code>.access` hung off the hub BC —
rejected by the user correction: it does not match the platform convention and blocks the
future-alignment goal.

**Ids** (BC and permission) are fresh `randomUUID()` at creation — NOT derived from `code`, because
`code` can be freed and re-registered (BR-HUB-APP-008); fresh UUIDs avoid id reuse across the
free/re-register cycle. Both rows are correlated to the `HubApp` by NAME (`code` for the BC,
`<code>.access` for the permission), not by a stored FK — there is no schema change to `HubApp`.

References **BR-HUB-APP (nueva)** — per-app BC + permission rule.

### D2 — Cross-BC writes go through EXTENDED IAM bridges (HR-BRIDGES-001 COMPLY)

`@app/hub` must NOT import anything from `@app/iam`. The new IAM writes cross the BC boundary through
zero-leak write ports in `@bridges/iam/`, following the pattern already used by
`IIamPermissionSeeder` / `IIamBoundedContextSeeder`. References **HR-BRIDGES-001** (COMPLY) and
**BR-HUB-APP-006** (mantiene — `@app/hub` keeps injecting only port tokens).

**Two write ports are involved, both extending an existing family:**

**(a) IAM permission writer** — `IIamPermissionWriter` at
`@bridges/iam/permission/ports/iam-permission-writer.port.ts`. Why `IIamPermissionSeeder` is
insufficient (verified): it is bulk-upsert only, has no remove, no name-based lookup, and does not
attach to a role. Proposed shape:

```
createForBoundedContext(input: { id; name; boundedContextId; roleIds? }, options: RepositoryOptions): Promise<void>
findIdByName(name: string, options?: RepositoryOptions): Promise<string | null>
deleteByName(name: string, options: RepositoryOptions): Promise<void>   // removes permission_role rows first, then the permission
attachToRole(permissionId: string, roleId: string, options: RepositoryOptions): Promise<void>
```

**(b) IAM bounded-context writer** — `IIamBoundedContextWriter` at
`@bridges/iam/bounded-context/ports/iam-bounded-context-writer.port.ts`. Why `IIamBoundedContextSeeder`
is insufficient (VERIFIED bridge-contract finding — the same shape as the permission seeder): it is
bulk-upsert only (`seedAll`), has no remove, and no name-based lookup. Deprovision needs to delete one
BC row; the collision guard and migration need to test a BC row by name. Proposed shape:

```
createForApp(input: { id; name; root; sort; isActive }, options: RepositoryOptions): Promise<void>
findIdByName(name: string, options?: RepositoryOptions): Promise<string | null>
deleteByName(name: string, options: RepositoryOptions): Promise<void>   // delete the bounded_context row by name
```

Both ports:

- DTOs reuse upstream / `@api/graphql` canonical types (`SeederPermission` /
  `IamCreatePermissionInput`; `SeederBoundedContext` / `IamCreateBoundedContextInput`;
  `RepositoryOptions`); **HR-ACL-001 COMPLY** — no `as unknown as` double cast, no near-duplicate
  local interfaces.
- Adapters live in the supplier's territory (`@bridges/iam/permission/adapters/`,
  `@bridges/iam/bounded-context/adapters/`), inject the iam create/find/delete services
  (`IamCreatePermissionsService`/`IamFindPermissionService`/`IamDeletePermissionByIdService` and the
  permissions-roles services; `IamCreateBoundedContextsService`/`IamFindBoundedContextService`/
  `IamDeleteBoundedContextByIdService` — all intra-BC for the iam adapter), and are registered
  zero-leak in `IamModule` + bridged in `BridgesModule`, mirroring `iam-permission-seeder` and
  `iam-bounded-context-seeder`.
- `findIdByName` uses the iam find service with a `where: { name: { [eq]: name } }` query statement.
- `deleteByName` (permission) cleans up the **pivot first, then the permission**; `deleteByName`
  (bounded context) deletes the single BC row.

Alternative considered: extend `IIamPermissionSeeder` / `IIamBoundedContextSeeder` with
remove/find/attach methods. Rejected — the seeder ports are semantically "bulk seed at boot";
conflating per-row runtime create/remove/find into them muddies the contract. Dedicated `*Writer`
ports keep each port single-purpose. The apply phase MAY consolidate if a seeder port turns out to
already expose enough; the binding decision is "a write port in `@bridges/iam/permission/` and one in
`@bridges/iam/bounded-context/` cover these methods", not the exact port names.

### D-collision — Namespace-collision guard (pre-write existence check, NOT a DB constraint)

The app's `code` enters a shared namespace (bounded-context names + permission names). A `code` that
collides with an existing name — e.g. `hub`, `iam`, or another satellite's `code` — must FAIL the
whole atomic registration. **Verified constraint reality: there is NO unique index on
`iam_bounded_context.name` or `iam_permission.name`** (only `row_id`/`id`). A colliding insert would
SILENTLY create a duplicate row, which would then (a) corrupt the `<code>.access` permission semantics
and (b) make the dashboard filter ambiguous. So the guard is an EXPLICIT pre-write check, not a
reliance on a DB error.

Inside the registration transaction, BEFORE the BC/permission inserts, the handler:

1. Calls `boundedContextWriter.findIdByName(code, repositoryOptions)`. If it returns a non-null id →
   throw a `ConflictException` with an operator-clear message (e.g. `Bounded context name "<code>" is
   already taken; choose a different app code`).
2. Calls `permissionWriter.findIdByName(code + '.access', repositoryOptions)`. If non-null → throw the
   same kind of `ConflictException` (`Permission "<code>.access" already exists`).

Either throw rolls the WHOLE registration TX back (no `HubApp`, no OAuth rows, no BC, no permission) —
the all-or-nothing invariant of the BR-HUB-APP-001 successor protects it. The checks run on the same
transaction `t`, so they see the rows written earlier in the same TX but not uncommitted rows from
other transactions; this is acceptable because `code` is also unique on `OAuthApplication` (the OAuth
provisioning already fails a duplicate `code`), giving a second, DB-enforced line of defense against
concurrent same-code registrations. References **BR-HUB-APP (nueva)** — collision-guard rule.

> Note for the reviewer: the guard maps the collision to a `ConflictException` (operator-clear) rather
> than swallowing a DB unique violation, because no such DB violation exists today. Adding a unique
> index on `name` is a separate schema change (Non-Goal). If that index is added later, the guard can
> be simplified to catch the DB error, but the explicit check remains correct and clearer.

### D3 — Per-app BC + permission created + attached to admin INSIDE the registration transaction (writes 5–7)

`HubCreateAppHandler.main` already owns the registration transaction (D3 of provisioning). Inside the
SAME `sequelize.transaction(async (t) => …)` callback, after the OAuth provisioning, the handler:

1. **(guard, D-collision)** `findIdByName(code)` on both writers; throw on collision.
2. **(write 5)** Creates the `IamBoundedContext` (`name = code`) via
   `IIamBoundedContextWriter.createForApp`, threading `repositoryOptions` (carries `t`).
3. **(write 6)** Creates the permission `<code>.access` tied to the new BC id via
   `IIamPermissionWriter.createForBoundedContext` (threading `t`).
4. **(write 7)** Attaches it to the `Administrator` role via `attachToRole` (threading `t`).

**Write count — registration TX = 7 writes (precise):** `HubApp` (1) + `OAuthApplication` (2) +
`OAuthClient` (3) + `OAuthApplicationClient` pivot (4) + per-app `IamBoundedContext` (5) +
`<code>.access` permission (6) + admin `permission_role` attach (7). The two `findIdByName` calls in
the guard are READS, not writes, so they do not count toward the seven.

Any throw rolls the WHOLE registration back — no "HubApp registered without its BC/permission" and no
"BC created but HubApp rolled back" intermediate states. This extends **BR-HUB-APP-001** from four
writes to seven plus the guard (semantic change → derogation + successor rule at promote time).
References the **BR-HUB-APP (nueva, sucesora de BR-HUB-APP-001)**.

The admin role id is the bootstrap constant `BOOTSTRAP_ADMIN_ROLE_ID`
(`a0000000-0000-4000-8000-000000000003`), the same anchor `IamBootstrapSeeder` uses. The attach is
best-effort-idempotent: if the role is absent (non-bootstrap environment) the writer's `attachToRole`
is a documented no-op rather than a hard failure, so registration is not coupled to the bootstrap
admin existing — see Risk R3.

### D4 — Per-app permission + BC removed INSIDE the deprovisioning transaction

`HubDeleteAppByIdHandler.main` already reads the app pre-TX and owns the deprovisioning transaction
(D6). Inside the SAME transaction callback, after `provisioner.deprovision(...)` and the `HubApp`
delete, the handler:

1. `IIamPermissionWriter.deleteByName(app.code + '.access', txMeta.repositoryOptions)` — removes the
   `permission_role` rows FIRST, then the `permission` row, all on `t`.
2. `IIamBoundedContextWriter.deleteByName(app.code, txMeta.repositoryOptions)` — removes the per-app
   `IamBoundedContext` row on `t`. The permission MUST be deleted before its BC (the permission's
   `boundedContextId` FK references the BC).

**Write count — deprovision TX is symmetric** with registration: it removes the OAuth identity
(application + client(s) + pivot + refresh tokens, as today), the `HubApp`, the per-app permission
(+ its `permission_role` pivots), and the per-app `IamBoundedContext` row. Any throw rolls the whole
deletion back. Extends **BR-HUB-APP-007** (semantic change → derogation + successor). References
**BR-HUB-APP (nueva, sucesora de BR-HUB-APP-007)**.

Order note (leaf → root): `permission_role` rows → `permission` row → `bounded_context` row, mirroring
the deprovision adapter's existing leaf-first deletion discipline.

### D5 — Server-side dashboard filter reads `@CurrentAccount().dPermissions.all`

`hubGetApps` must filter to apps the caller can see. The filter is **server-side** (the read path is
the single trust boundary; client-side filtering would leak the full catalog over the wire).

Threading:

- `HubGetAppsResolver` and `HubGetAppsController` gain `@CurrentAccount() currentAccount: IamAccount`
  and pass it to the handler — mirroring `HubToggleFavoriteAppResolver` (verified pattern). These are
  `@aurora-catalyst-generated` files edited in place; the `MANUALLY MAINTAINED` / `FIX 3` blocks are
  preserved (**HR-CODEGEN-001 COMPLY**).
- `HubGetAppsHandler.main` gains a `currentAccount: IamAccount` parameter. After the service returns
  the apps, it filters: keep app `a` iff `(a.code + '.access') ∈ currentAccount.dPermissions.all`.
  This is even simpler than the prior `hub.app.<code>.access` build — the name is just
  `${code}.access`. `dPermissions.all` is read via a LOCALIZED narrowing at the use site (the field is
  typed `any` on the model); no `Raw*` interface, no double cast (**HR-ACL-001 COMPLY**).

Admin sees all because admin's `dPermissions.all` contains every per-app permission (attached at
creation by D3 and by the migration). **No `isMaster`/`isAdmin` special-casing** — the filter is
uniform; admins pass it by holding the permissions. References **BR-HUB-APP (nueva)** — visibility
filter rule — and **BR-HUB-APP-004** (mantiene: the `hub.dashboard.access` gate is unchanged; the
filter runs AFTER authorization).

Edge case — the filter is **inclusive only for apps with a known permission**: an app whose permission
row somehow does not exist (e.g. a brief window before the migration pass on first boot) would be
invisible to everyone including admin. The migration (D6) is what guarantees every app has a BC +
permission; see Risk R1.

### D6 — Idempotent migration of pre-existing apps via a boot seeder pass

Apps registered BEFORE this change have no per-app BC row and no per-app permission row. A boot pass
reconciles them:

- For every existing `HubApp`, ensure the `IamBoundedContext` named `code` exists (create via the
  bounded-context writer port if `findIdByName` returns null) and the permission `<code>.access`
  exists tied to it (create via the permission writer port if missing) and is attached to the
  `Administrator` role.
- **Idempotent**: uses `findIdByName` (on both writers) to skip apps already converged; creates only
  the missing ones. Re-running on every boot is a no-op once converged. It NEVER deletes dynamic BCs
  or permissions.

Placement: a dedicated seeder (e.g. `HubPerAppPermissionSeeder`) registered as a provider of an
EXISTING module (HubModule), `OnApplicationBootstrap`, gated by `bootstrapSeederIsEnabled()` like the
other seeders. NOT a shadow module (**HR-MODULES-001 COMPLY**). It reads `HubApp` rows via the hub
get/paginate service (intra-BC) and writes BCs/permissions/attachments via the two writer ports
(cross-BC). References **BR-HUB-APP (nueva)** — migration rule.

**Boot reconciliation — the critical question, ANSWERED:** the existing boot seeders
(`HubSeeder`/`IamSeeder`) UPSERT BCs and permissions BY `id` with `updateOnDuplicate` and
`conflictAttributes: ['id']`. They DO NOT delete rows absent from the static seed. Therefore dynamic
per-app BCs and permissions **survive every boot reconciliation** — there is NO blocker here. The
migration pass and the static seed coexist: the static seed never touches the dynamic rows (different
ids), and the migration pass never duplicates (idempotent by name).

### D7 — Test strategy (TDD active; runner `pnpm --filter @aurora-catalyst/backend test`)

This change writes hand-written logic in CLI-generated handlers and two new bridge ports/adapters. TDD
is mandatory (Complex tier). Sequence test-first per `superpowers:test-driven-development`. Runner:
`pnpm --filter <backend-pkg> test` (resolve the exact filter from `backend/package.json` `name`);
scope each run to the file under test, not the whole suite.

Unit tests (mock the writer ports with object literals per the cross-BC skill — no need to mock iam
services):

- `hub-create-app.handler.spec.ts` — extend: per-app BC (`name = code`) + permission `<code>.access`
  created + attached to admin inside the transaction; collision guard throws when `findIdByName`
  returns non-null (BC name taken OR permission name taken) → no HubApp; rollback when any writer
  throws leaves NO HubApp.
- `hub-delete-app-by-id.handler.spec.ts` — extend: permission removed (pivot-first) AND per-app BC
  removed inside the transaction (permission before BC); rollback when a writer throws leaves the
  HubApp + permission + BC intact.
- `hub-get-apps.handler.spec.ts` — extend: filters apps to those whose `${code}.access` ∈
  `dPermissions.all`; admin (holding all) gets all; a user with a subset gets the subset; empty
  permissions → empty list.
- New `iam-permission-writer.adapter.spec.ts` — create/find-by-name/delete-by-name (pivot-first
  order)/attach-to-role call the right iam services with the threaded transaction.
- New `iam-bounded-context-writer.adapter.spec.ts` — create-for-app/find-by-name/delete-by-name call
  the right iam bounded-context services with the threaded transaction.

E2E against the real DB (per `catalyst-backend-testing` — seed `dPermissions.all`):

- Registration creates the per-app `IamBoundedContext` row, the `<code>.access` permission row tied to
  it, AND the admin `permission_role` attachment.
- Registration with a colliding `code` (e.g. `hub`) FAILS atomically — no HubApp, no BC, no permission
  written (operator-clear `ConflictException`).
- Deprovision removes the permission, its `permission_role` rows, AND the per-app BC row.
- Dashboard filter returns only the permitted apps for a non-admin caller; all apps for admin.
- Boot reconciliation: a dynamic per-app BC + permission created by registration SURVIVE a boot (the
  static re-seed does not delete them); the migration pass is a no-op once converged.

Guard caveat (per `catalyst-backend-testing` / `reference_jest_auth_esm_limitation`): `@Auth`-decorated
resolvers/controllers are exercised via e2e + code-review, not ts-jest unit tests; the handler is the
unit-test surface.

## Risks / Trade-offs

- **R1 — Window where an app has no BC/permission row** → an app registered on a cold boot before the
  migration pass runs, or any drift, would be invisible to everyone. **Mitigation**: registration
  (D3) creates the BC + permission in the SAME transaction as the HubApp, so a committed HubApp always
  has them. The migration (D6) only covers PRE-EXISTING apps and is idempotent; it converges on first
  boot. New apps never hit this window.
- **R2 — `dPermissions` staleness** → a freshly granted per-app permission is not in a user's
  already-issued JWT/`dPermissions.all` until the next login/refresh. **Mitigation**: this is the
  documented, accepted behavior of the shipped refresh-on-token-issuance; admins are attached at
  creation so the operator sees the app immediately on their next refresh. No extra work.
- **R3 — Admin role absent in non-bootstrap environments** → `attachToRole` to
  `BOOTSTRAP_ADMIN_ROLE_ID` could fail if that role does not exist. **Mitigation**: `attachToRole` is
  a documented no-op when the role is missing (find-then-insert-missing), so registration is never
  coupled to the bootstrap admin existing. The next `IamBootstrapSeeder.seedPermissionRoles` boot
  pass also attaches all permissions to the admin role unconditionally, providing a second
  convergence path.
- **R4 — Extending two atomic transactions raises rollback surface** → registration goes 4 → 7
  writes; deprovision grows symmetrically. **Mitigation**: the transaction pattern is already proven
  (D3/D6); the new writes join the same `t`; e2e rollback tests assert all-or-nothing for both create
  and delete.
- **R5 — Collision guard relies on application code, not a DB constraint** → without a unique index on
  `name`, a concurrent same-`code` registration could in theory slip a duplicate past the pre-write
  read. **Mitigation**: `OAuthApplication.code` IS DB-unique, and the OAuth provisioning is inside the
  same TX, so a concurrent duplicate `code` fails at the OAuth layer regardless. The explicit pre-write
  check covers the common operator case (re-using `hub`/`iam`/an existing app code) with a clear
  error. Adding a DB unique index on `name` is a noted, out-of-scope hardening.
- **R6 — Bridge surface growth** → two new write ports (`IIamPermissionWriter`,
  `IIamBoundedContextWriter`) add cross-BC API. **Mitigation**: single-purpose ports, zero-leak
  registration, canonical types only (HR-ACL-001 / HR-BRIDGES-001); reviewed in the verification gate.
- **R7 — Re-registering a freed `code`** (BR-HUB-APP-008) → deleting an app frees its `code`; a new
  app with the same `code` derives the same BC name + permission name. **Mitigation**: D4 deletes the
  old permission + BC by name inside the deprovision transaction, so the names are free; D1 generates
  fresh UUIDs on re-registration. No id reuse, no stale rows.

## Migration Plan

1. Add the `IIamPermissionWriter` port + adapter + token + bridge entry (`@bridges/iam/permission/`)
   and the `IIamBoundedContextWriter` port + adapter + token + bridge entry
   (`@bridges/iam/bounded-context/`), both registered zero-leak in `IamModule` + bridged in
   `BridgesModule`.
2. Extend `HubCreateAppHandler` (D3 + D-collision) and `HubDeleteAppByIdHandler` (D4) inside their
   existing transactions.
3. Thread `@CurrentAccount` into `HubGetAppsResolver`/`HubGetAppsController`/`HubGetAppsHandler` and
   add the filter (D5).
4. Add the `HubPerAppPermissionSeeder` migration pass (D6).
5. Deploy. On first boot, the migration pass creates the missing per-app BCs + permissions for
   pre-existing apps and attaches the permissions to admin. The static seed coexists (upsert-by-id, no
   delete).

**Rollback strategy**: revert the code. The dynamic per-app `IamBoundedContext` and `<code>.access`
permission rows left in the DB are harmless (no consumer once the filter code is gone; the static seed
never deletes them). Optionally, an operator can delete them via the IAM admin UI. No schema migration
to undo (no `HubApp` schema change, and the collision guard added no DB constraint).

## Open Questions

- **Q1 — Port consolidation**: should the new methods live on NEW `*Writer` ports (D2, recommended) or
  extend the existing `*Seeder` ports? Apply phase decides the exact port names; the binding
  constraint is "a write port in `@bridges/iam/permission/` with create/find-by-name/delete-by-name/
  attach-to-role, and one in `@bridges/iam/bounded-context/` with create-for-app/find-by-name/
  delete-by-name, both accepting a transaction".
- **Q2 — Detach-from-role on deprovision**: `deleteByName` (permission) removes `permission_role` rows
  for the permission across ALL roles (not just admin) before deleting the permission. Confirmed as
  the intended cleanup (a deleted app's permission must not linger attached to any role). Flagged for
  the reviewer to confirm no role-side invariant depends on the pivot row surviving.
- **Q3 — `paginate` / `find-by-id` filtering**: the visibility filter is scoped to `hubGetApps` (the
  dashboard read) per the proposal. The admin `hub/app` paginate/find operations keep their
  `hub.app.*` gates and are NOT filtered (they are the admin catalog, not the user dashboard).
  Confirmed in scope boundary; flagged so the reviewer does not expect filtering there.
- **Q4 — DB unique index on `name`**: the collision guard is application-level because no unique index
  exists on `iam_bounded_context.name` / `iam_permission.name` today (verified). Should a follow-up add
  that index to harden against concurrent same-`code` registration? Flagged as a Non-Goal here; the
  reviewer should confirm the application-level guard is sufficient for this change's scope.
