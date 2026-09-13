## Purpose

This capability turns each registered satellite `HubApp` into a first-class IAM bounded context
with its own deterministic permission (`hub.app.<code>.access`), so per-app visibility on the
launchpad dashboard is enforced by ordinary permission checks instead of a hardcoded app list. It
governs the full lifecycle — collision-guarded creation, attachment to the bootstrap Administrator
role, cleanup at deprovisioning, and reconciliation of apps registered before this mechanism
existed — so satellite apps compose with Aurora's existing permission model rather than requiring
a parallel authorization path.

## Requirements

### Requirement: Per-app bounded context and deterministic permission name

Each registered satellite `HubApp` SHALL enter the central platform's permission namespace as a
first-class bounded context: the system SHALL create an `IamBoundedContext` row whose `name` equals
the app's `code`, and a dynamic IAM permission whose name is derived deterministically as
`hub.app.<code>.access` (for example, `code = facturacion` → bounded context `facturacion` and permission
`hub.app.facturacion.access`). The prefix `hub.app.` isolates satellite-app permissions from static
platform BC permissions (e.g. `hub.launchpad.access`, `iam.account.access`). The permission SHALL be
tied to the NEW per-app bounded context's id, NOT to the static `hub` bounded context. Because
`HubApp.code` is unique, immutable after registration, and constrained to lowercase alphanumeric plus
hyphens (`maxLength: 64`), the derived bounded-context name (≤128) and permission name (`hub.app.` +
`code` + `.access`, ≤79 chars, under `maxLength: 128`) are stable, human-readable identifiers. The
bounded context's `id` and the permission's `id` SHALL each be a fresh `randomUUID()` generated at
creation — NOT derived from `code` — so re-registering a freed `code` (BR-HUB-APP-008) never reuses a
derogated id. Both rows are correlated to their `HubApp` by NAME (`code` for the bounded context,
`hub.app.<code>.access` for the permission), not by a stored foreign key; there SHALL be no schema
change to `HubApp`.

#### Scenario: Bounded context and permission derived from code

- **WHEN** a `HubApp` with `code = facturacion` is registered
- **THEN** the system creates an `IamBoundedContext` whose `name` is `facturacion`
- **AND** the system derives the permission name `hub.app.facturacion.access` tied to that bounded context

#### Scenario: Fresh ids per registration

- **WHEN** a `HubApp` is registered
- **THEN** the per-app bounded context's `id` and the permission's `id` are freshly generated UUIDs,
  not derived from `code`

#### Scenario: Re-registering a freed code gets new ids

- **WHEN** a `HubApp` with `code = facturacion` is deleted and a new `HubApp` with the same `code` is
  registered afterwards
- **THEN** the new registration creates a bounded context `facturacion` and a permission
  `hub.app.facturacion.access` with NEW UUID ids, reusing no derogated identifier

### Requirement: Namespace-collision guard at registration

Registering a `HubApp` SHALL fail the entire atomic registration when the app's `code` collides with
an existing bounded-context name or permission name (for example `hub` or `iam`). Because neither
`iam_bounded_context.name` nor `iam_permission.name` carries a database-level unique index today, the
guard SHALL be an EXPLICIT pre-write existence check inside the registration transaction — looking the
name up through the cross-bounded-context write ports before inserting — and SHALL NOT rely on a
database unique-constraint violation. On collision the system SHALL throw an operator-clear error (a
`ConflictException` whose message names the taken bounded-context name or permission name) and the
whole transaction SHALL roll back, leaving no `HubApp`, no OAuth records, no bounded context, and no
permission. The check SHALL cover both the bounded-context name (`code`) and the permission name
(`hub.app.<code>.access`).

#### Scenario: Colliding bounded-context name fails atomically

- **WHEN** an operator registers a `HubApp` whose `code` equals an existing bounded-context name (for
  example `hub`)
- **THEN** the registration throws an operator-clear `ConflictException` naming the taken bounded-context name
- **AND** no `HubApp`, OAuth record, bounded context, or permission row is persisted

#### Scenario: Colliding permission name fails atomically

- **WHEN** an operator registers a `HubApp` whose derived permission name `hub.app.<code>.access` already
  exists
- **THEN** the registration throws an operator-clear `ConflictException` naming the taken permission
- **AND** the entire transaction rolls back leaving no rows persisted

#### Scenario: Non-colliding code registers successfully

- **WHEN** an operator registers a `HubApp` whose `code` matches no existing bounded-context name and
  whose `hub.app.<code>.access` matches no existing permission name
- **THEN** the guard passes and registration proceeds to create the bounded context and permission

### Requirement: Per-app bounded context and permission created and attached to Administrator at registration

Registering a `HubApp` SHALL create its per-app `IamBoundedContext` (`name = code`) and its per-app
permission `hub.app.<code>.access` tied to that bounded context, and SHALL attach the permission to the
bootstrap `Administrator` role (`BOOTSTRAP_ADMIN_ROLE_ID = a0000000-0000-4000-8000-000000000003`) so
administrators see every app immediately. All three writes SHALL cross the bounded-context boundary
through the IAM bounded-context write port and the IAM permission write port in `@bridges/iam/`
(HR-BRIDGES-001); the HUB create handler SHALL inject only the port tokens and SHALL NOT import any
`@app/iam` service or repository directly (implements BR-HUB-APP-006). The attach SHALL be
best-effort-idempotent: when the `Administrator` role is absent (a non-bootstrap environment) the
attach SHALL be a documented no-op rather than a hard failure, so registration is never coupled to the
bootstrap admin existing.

#### Scenario: Bounded context, permission, and admin attachment created on registration

- **WHEN** a `HubApp` is registered successfully in an environment where the `Administrator` role exists
- **THEN** a `bounded_context` row named `<code>` exists
- **AND** a `permission` row named `hub.app.<code>.access` exists tied to that bounded context
- **AND** a `permission_role` row attaches that permission to the `Administrator` role

#### Scenario: Cross-BC writes route through the bridge ports

- **WHEN** the per-app bounded context, permission, and attachment are written during registration
- **THEN** the writes are performed by the IAM bounded-context and permission writer adapters invoked
  through the port tokens
- **AND** the HUB create handler holds no direct reference to any `@app/iam` service or repository

#### Scenario: Attach is a no-op when the Administrator role is absent

- **WHEN** a `HubApp` is registered in an environment where the bootstrap `Administrator` role does not
  exist
- **THEN** the bounded context and permission are still created and the attach step no-ops without error
- **AND** the registration succeeds

### Requirement: Per-app bounded context and permission removed at deprovisioning

Deleting a `HubApp` SHALL remove its per-app permission `hub.app.<code>.access` together with all of its
`permission_role` attachments (across ALL roles, not only `Administrator`) AND its per-app
`IamBoundedContext` row. The cleanup SHALL delete the `permission_role` pivot rows FIRST, then the
`permission` row, then the `bounded_context` row (leaf → root), so no foreign-key or orphan issue
arises (the permission's `boundedContextId` references the per-app bounded context). These writes SHALL
cross the bounded-context boundary through the IAM permission and bounded-context write ports
(HR-BRIDGES-001); the HUB delete handler SHALL inject only the port tokens and SHALL NOT import any
`@app/iam` service or repository directly (implements BR-HUB-APP-006). Removing the bounded context and
permission with the OAuth identity introduces no new delete asymmetry (implements BR-HUB-APP-008): the
security artifacts (credentials, grants, and now the per-app bounded context and permission) are
hard-deleted while the `HubApp` row remains as catalog history.

#### Scenario: Permission, its attachments, and bounded context removed on deletion

- **WHEN** a registered `HubApp` with `code = facturacion` is deleted
- **THEN** the `permission` row `hub.app.facturacion.access` no longer exists
- **AND** all `permission_role` rows that attached that permission to any role no longer exist
- **AND** the `bounded_context` row named `facturacion` no longer exists

#### Scenario: Deletion order is pivot then permission then bounded context

- **WHEN** the per-app permission and bounded context are removed during deprovisioning
- **THEN** the `permission_role` rows are deleted before the `permission` row
- **AND** the `permission` row is deleted before the `bounded_context` row

#### Scenario: Cross-BC removal routes through the bridge ports

- **WHEN** the per-app permission and bounded context are removed during deprovisioning
- **THEN** the writes are performed by the IAM permission and bounded-context writer adapters invoked
  through the port tokens
- **AND** the HUB delete handler holds no direct reference to any `@app/iam` service or repository

### Requirement: Server-side dashboard visibility filter

The launchpad read `hubGetApps` SHALL, AFTER its `hub.launchpad.access` authorization (BR-HUB-APP-004,
unchanged), filter the returned apps server-side to ONLY those whose per-app permission is present in
the caller's `@CurrentAccount().dPermissions.all`. An app `a` SHALL be returned iff
`hub.app.<a.code>.access ∈ currentAccount.dPermissions.all`. The filter SHALL be uniform with NO
`isMaster` / `isAdmin` special-casing: an administrator sees every app because the administrator HOLDS
every per-app permission (attached at creation and by the migration), not because of a bypass. The
filter SHALL run server-side because the read path is the single trust boundary; client-side filtering
would leak the full catalog over the wire. The narrowing of `dPermissions.all` (typed `any` on the
model) SHALL be performed with a localized assertion at the use site — no `Raw*` interface, no
`as unknown as` double cast (HR-ACL-001).

#### Scenario: Non-admin sees only permitted apps

- **WHEN** an authenticated non-admin user whose `dPermissions.all` contains `hub.app.facturacion.access`
  but not `hub.app.nominas.access` opens the launchpad
- **THEN** `hubGetApps` returns the `facturacion` app and omits the `nominas` app

#### Scenario: Admin sees all apps without special-casing

- **WHEN** an administrator whose `dPermissions.all` holds every per-app permission opens the dashboard
- **THEN** `hubGetApps` returns every active app
- **AND** the filter applies uniformly, with no admin bypass branch

#### Scenario: User with no per-app permissions sees an empty list

- **WHEN** an authenticated user holding `hub.launchpad.access` but no `hub.app.<code>.access` permission
  opens the launchpad
- **THEN** `hubGetApps` authorizes the request and returns an empty list of apps

#### Scenario: An app with no permission row is invisible to everyone

- **WHEN** an active app exists whose `hub.app.<code>.access` permission row does not exist (a transient
  pre-migration window)
- **THEN** the app is omitted from `hubGetApps` for every caller, including administrators

### Requirement: Idempotent reconciliation of pre-existing apps

A boot seeder pass SHALL reconcile every `HubApp` registered BEFORE this change by ensuring its per-app
`IamBoundedContext` (`name = code`) exists and its per-app permission `hub.app.<code>.access` exists
and that the permission is attached to the `Administrator` role. The pass SHALL handle two cases per
app: (1) `hub.app.<code>.access` already exists → skip entirely; (2) permission missing → create the
bounded context (if missing), create the permission with the canonical `hub.app.<code>.access` name,
and attach to the `Administrator` role. The pass SHALL be idempotent: it SHALL look the bounded context
and permission up by name and create only the missing ones, so re-running on every boot is a no-op once
converged. The pass SHALL NEVER delete dynamic per-app bounded contexts or permissions. It SHALL be
registered as a provider of an EXISTING module (no shadow module, HR-MODULES-001), run
`OnApplicationBootstrap`, and be gated by the existing `bootstrapSeederIsEnabled()` flag like the other
seeders. The static boot seed and this reconciliation pass SHALL coexist without conflict: the static
seed upserts bounded contexts and permissions by `id` and never deletes rows absent from the static
seed, so dynamic per-app rows survive every boot reconciliation.

#### Scenario: Missing bounded context and permission created on boot

- **WHEN** the application boots with a pre-existing `HubApp` that has no `<code>` bounded context and
  no `hub.app.<code>.access` permission
- **THEN** the migration pass creates the bounded context and the permission and attaches the permission
  to the `Administrator` role

#### Scenario: Migration is idempotent across boots

- **WHEN** the application boots again after the migration has already created the per-app bounded
  contexts and permissions
- **THEN** the pass finds each bounded context and permission by name and creates nothing
- **AND** it deletes no dynamic bounded context or permission

#### Scenario: Dynamic rows survive the static re-seed

- **WHEN** the application boots and the static seed runs its upsert-by-id pass
- **THEN** the dynamic `<code>` bounded contexts and `hub.app.<code>.access` permissions (which have
  different ids) are left intact
