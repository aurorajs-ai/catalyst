# Tasks — add-hub-per-app-access-permission

DEV MODE: **Solution**. Tier: **Complex** (two new cross-BC bridge write ports + hand-written logic in
two atomic transactions + a namespace-collision guard + a server-side filter + a boot migration). TDD
is ACTIVE for all hand-written logic. Test runner: `pnpm --filter <backend-pkg> test` (resolve the exact
filter from `backend/package.json`'s `name`); scope each run to the file under test, not the whole suite.

TDD scope note: the handlers and transports carry the `@aurora-catalyst-generated` header and are edited
IN SITU (HR-CODEGEN-001). The TEST surface is the hand-written LOGIC added inside the handlers and the
new bridge adapters — NOT the regenerable scaffold. Pure transport plumbing (threading
`@CurrentAccount` in the resolver/controller) is `@Auth`-decorated and exercised via e2e + code-review,
not ts-jest unit tests (per `catalyst-backend-testing` and the Jest `@Auth` ESM limitation).

## 1. Cross-BC IAM permission write port + adapter (D2a)

- [x] 1.1 Write the FAILING unit spec `iam-permission-writer.adapter.spec.ts`: `createForBoundedContext`,
  `findIdByName`, `deleteByName` (pivot-first order), and `attachToRole` each call the right iam
  services with the threaded `RepositoryOptions`/transaction; `attachToRole` no-ops when the role is
  absent. Mock the iam create/find/delete permission services and the permissions-roles services with
  object literals. See it FAIL.
- [x] 1.2 Define the `IIamPermissionWriter` port at
  `@bridges/iam/permission/ports/iam-permission-writer.port.ts` with
  `createForBoundedContext(input, options)`, `findIdByName(name, options?)`, `deleteByName(name, options)`
  (removes `permission_role` rows first, then the `permission`), `attachToRole(permissionId, roleId, options)`.
  DTOs reuse canonical upstream / `@api/graphql` types (`IamCreatePermissionInput` shape /
  `SeederPermission` / `RepositoryOptions`) — no `as unknown as` double cast (HR-ACL-001).
- [x] 1.3 Implement the adapter at `@bridges/iam/permission/adapters/iam-permission-writer.adapter.ts`
  injecting the iam create/find/delete permission services + `IamCreatePermissionsRolesService` /
  `IamDeletePermissionsRolesService`; `findIdByName` uses the find service with a `where: { name }`
  query; `deleteByName` deletes the pivot leaf-first; `attachToRole` is a find-then-insert-missing no-op
  when the role is absent. Make 1.1 GREEN; refactor.
- [x] 1.4 Register the adapter zero-leak in `IamModule` (binds the port token to the adapter) and bridge
  it in `BridgesModule`, mirroring `iam-permission-seeder`. Export the port token + DTOs through the
  public barrel (`@bridges/iam/permission/ports`) — no deep-path imports (HR-BARRELS-001).

## 2. Cross-BC IAM bounded-context write port + adapter (D2b)

- [x] 2.1 Write the FAILING unit spec `iam-bounded-context-writer.adapter.spec.ts`: `createForApp`
  (fresh id, `name`/`root` = code, `isActive`), `findIdByName`, and `deleteByName` each call the right
  iam bounded-context services (`IamCreateBoundedContextsService` / `IamFindBoundedContextService` /
  `IamDeleteBoundedContextByIdService`) with the threaded transaction. Mock the iam services with object
  literals. See it FAIL.
- [x] 2.2 Define the `IIamBoundedContextWriter` port at
  `@bridges/iam/bounded-context/ports/iam-bounded-context-writer.port.ts` with
  `createForApp(input, options)`, `findIdByName(name, options?)`, `deleteByName(name, options)`. Verified:
  the existing `IIamBoundedContextSeeder.seedAll` is bulk/upsert-only with no find-by-name and no remove,
  so this sibling write port is required. DTOs reuse canonical upstream / `@api/graphql` types
  (`SeederBoundedContext` / `IamCreateBoundedContextInput` shape / `RepositoryOptions`) — no double cast
  (HR-ACL-001).
- [x] 2.3 Implement the adapter at
  `@bridges/iam/bounded-context/adapters/iam-bounded-context-writer.adapter.ts` injecting the iam
  bounded-context create/find/delete services; `findIdByName` uses the find service with a
  `where: { name }` query; `deleteByName` resolves the id by name then deletes by id. Make 2.1 GREEN;
  refactor.
- [x] 2.4 Register the adapter zero-leak in `IamModule` and bridge it in `BridgesModule`, mirroring
  `iam-bounded-context-seeder`. Export the port token + DTOs through the public barrel
  (`@bridges/iam/bounded-context/ports`) — no deep-path imports (HR-BARRELS-001).

## 3. Per-app BC + permission created + attached to admin, with collision guard, INSIDE the registration transaction (D1, D3, D-collision)

- [x] 3.1 Extend the FAILING spec `hub-create-app.handler.spec.ts`: inside the existing transaction (a)
  the collision guard calls `findIdByName(code)` on the BC writer and `findIdByName(code + '.access')`
  on the permission writer, and throws an operator-clear `ConflictException` (no HubApp) when EITHER
  returns non-null; (b) on no collision, the per-app `IamBoundedContext` (fresh `randomUUID` id,
  `name`/`root` = code) is created, then the permission `<code>.access` (fresh `randomUUID` id, tied to
  the new BC id) is created, then it is attached to `BOOTSTRAP_ADMIN_ROLE_ID`, all threading `t`; (c) when
  any writer throws, the whole registration rolls back (no HubApp). Mock both writer ports with object
  literals. See it FAIL.
- [x] 3.2 Edit `app/application/create/hub-create-app.handler.ts` (in situ, preserve
  `MANUALLY MAINTAINED` blocks; HR-CODEGEN-001) to, inside the same `sequelize.transaction` callback and
  AFTER the OAuth provisioning: run the collision guard (two `findIdByName` reads → throw
  `ConflictException` on hit), then `boundedContextWriter.createForApp` (5th write),
  `permissionWriter.createForBoundedContext` tied to the new BC id (6th write), and `attachToRole` to the
  admin role (7th write), threading `repositoryOptions`. Make 3.1 GREEN; refactor.

## 4. Per-app permission + BC removed INSIDE the deprovisioning transaction (D4)

- [x] 4.1 Extend the FAILING spec `hub-delete-app-by-id.handler.spec.ts`: inside the existing
  deprovisioning transaction the per-app permission named `app.code + '.access'` is removed via
  `deleteByName` (pivot rows first, then the permission) and the per-app `IamBoundedContext` named
  `app.code` is removed via the BC writer's `deleteByName` — permission BEFORE bounded context — all
  threading `t`; when a writer throws, the whole deletion rolls back (HubApp + permission + BC intact).
  See it FAIL.
- [x] 4.2 Edit `app/application/delete/hub-delete-app-by-id.handler.ts` (in situ, preserve manual blocks)
  to call `permissionWriter.deleteByName(app.code + '.access', repositoryOptions)` then
  `boundedContextWriter.deleteByName(app.code, repositoryOptions)` inside the same transaction callback,
  after `provisioner.deprovision(...)`. Make 4.1 GREEN; refactor.

## 5. Server-side dashboard visibility filter (D5)

- [x] 5.1 Extend the FAILING spec `hub-get-apps.handler.spec.ts`: the handler accepts a
  `currentAccount: IamAccount` parameter and filters returned apps to those whose
  `${a.code}.access` ∈ `currentAccount.dPermissions.all`; admin (holding all) gets all; a subset user
  gets the subset; empty permissions → empty list; an app with no permission row is omitted. See it FAIL.
- [x] 5.2 Edit `app/application/get/hub-get-apps.handler.ts` (in situ) to add the `currentAccount`
  parameter and apply the post-service filter (`(a.code + '.access') ∈ dPermissions.all`), reading
  `dPermissions.all` via a LOCALIZED narrowing at the use site — no `Raw*` interface, no double cast
  (HR-ACL-001). Make 5.1 GREEN; refactor.
- [x] 5.3 Thread `@CurrentAccount() currentAccount: IamAccount` into
  `app/resolvers/hub-get-apps.resolver.ts` and `app/controllers/hub-get-apps.controller.ts` and pass it
  to the handler, mirroring `HubToggleFavoriteAppResolver`. Generated transports edited in situ; preserve
  `MANUALLY MAINTAINED` / `FIX` blocks (HR-CODEGEN-001). No unit spec — `@Auth`-decorated, covered by
  e2e (Section 7) + code-review.

## 6. Idempotent boot migration of pre-existing apps (D6)

- [x] 6.1 Write the FAILING spec `hub-per-app-permission.seeder.spec.ts`: for each existing `HubApp`,
  `findIdByName` is consulted on both writers and only the missing `<code>` bounded contexts and
  `<code>.access` permissions are created (via the writer ports) and the permission attached to admin; an
  already-converged catalog creates nothing; no dynamic bounded context or permission is ever deleted.
  See it FAIL.
- [x] 6.2 Implement `HubPerAppPermissionSeeder` (`OnApplicationBootstrap`, gated by
  `bootstrapSeederIsEnabled()`), registered as a provider of an EXISTING module (HubModule) — NOT a
  shadow module (HR-MODULES-001). It reads `HubApp` rows via the hub get/paginate service (intra-BC) and
  writes via the two writer ports (cross-BC). Make 6.1 GREEN; refactor.

## 7. End-to-end tests against the real DB

- [x] 7.1 E2E: registering a `HubApp` creates the per-app `IamBoundedContext` row (`name = code`), the
  `<code>.access` permission row tied to it, AND the admin `permission_role` attachment (seed
  `dPermissions.all` per `catalyst-backend-testing`).
- [x] 7.2 E2E: registering a `HubApp` whose `code` collides with an existing bounded-context or
  permission name (e.g. `hub`) FAILS atomically with an operator-clear `ConflictException` — no HubApp,
  no OAuth record, no bounded context, no permission written.
- [x] 7.3 E2E: deleting a `HubApp` removes the per-app permission, all its `permission_role` rows, AND
  the per-app `IamBoundedContext` row; assert all-or-nothing on an injected failure (rollback leaves
  HubApp + permission + BC intact).
- [x] 7.4 E2E: `hubGetApps` returns only the permitted apps for a non-admin caller and all apps for an
  admin caller; a caller with no `<code>.access` permission gets an empty list.
- [x] 7.5 E2E boot reconciliation: a dynamic per-app BC + permission created by registration SURVIVE a
  boot (the static seed upserts by id and does not delete them); the migration pass is a no-op once
  converged.

## 8. Optional rule citations (HR/BR aids)

- [ ] 8.1 (Optional) Add `@rule` JSDoc citations in the create/delete handlers, the migration seeder, and
  the writer adapters for the successor BR-HUB-APP rules once their identifiers exist post-promote
  (citations are aids, not enforced).

## 9. Verification gates (FRESH context — NOT the implementer)

- [ ] 9.1 `/security-review` over the change's diff in FRESH context — this change touches the security
  surface (IAM bounded-context + permission lifecycle, `dPermissions`-based authorization filter,
  cross-BC IAM writes, admin role attach, namespace-collision guard). Fix confirmed findings before 9.2.
- [ ] 9.2 `judgment-day` (Complex tier): blind dual review of the diff → fix confirmed issues → re-judge.
  The review MUST judge TEST QUALITY (would each new test FAIL if the logic broke?), not just presence.

## 10. Archive + business-rules crystallization

- [ ] 10.1 Commit (Conventional Commits, no AI attribution) and run `/opsx:archive` for the change.
- [ ] 10.2 Run `/business-rules:promote` after archive to crystallize the declared rule actions: derogate
  BR-HUB-APP-001 + create its seven-write successor (with the collision guard); derogate BR-HUB-APP-007 +
  create its successor that also removes the per-app permission and bounded context; create the new
  BR-HUB-APP rules (per-app BC + permission lifecycle, collision guard, server-side visibility filter,
  idempotent migration). BR-HUB-APP-004, -006, -008 are `mantiene` — referenced, not touched. New rule
  bodies (statement + exhaustive cases) require manual authoring per the promote report; identifiers are
  NEVER reused (convention #7 / #2).
- [ ] 10.3 Run `pnpm br:generate && pnpm br:validate` after promote; do not finalize if it fails.
