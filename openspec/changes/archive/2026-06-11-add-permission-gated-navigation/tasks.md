## 1. Session surface — extend the `CurrentAccountService` port (Framework, `@aurora`)

- [x] 1.1 Extend the port contract in `frontend/src/@aurora/modules/authentication/shared/current-account.service.ts`: add `permissions: Signal<readonly string[]>`, `permissionsLoaded: Signal<boolean>`, and `hasPermission(permission: string): boolean` (design D1). JSDoc each member; keep the port IAM-free.

## 2. Anonymous adapter — implement the extended contract (Framework, `@aurora`)

- [x] 2.1 (TEST) Add a failing spec for `AnonymousCurrentAccountAdapter`: `permissions` is empty, `permissionsLoaded` is true immediately, every `hasPermission(...)` returns false, and `load()` issues no query. Runner: `pnpm --filter aurora-front test` scoped to the adapter spec.
- [x] 2.2 Implement the extended contract in `frontend/src/@aurora/modules/authentication/shared/adapters/anonymous-current-account.adapter.ts` (design D2). Make 2.1 pass. Verify the spec FAILS if `permissionsLoaded` is left false (non-tautological).

## 3. Permission guard — reusable factory (Framework, `@aurora`)

- [x] 3.1 (TEST) Add a failing spec for `permissionGuard(permission)` using `TestBed` + a fake `CurrentAccountService`: (a) allows when the permission is held, (b) denies and redirects to the landing route (`/`) when absent, (c) AWAITS readiness — a navigation that fires while `permissionsLoaded` is false must resolve only after permissions settle, then decide on the loaded set (design D3, D4). Each assertion must fail if the guard logic is inverted/removed.
- [x] 3.2 Implement `frontend/src/@aurora/modules/authentication/guards/permission.guard.ts` as a `CanActivate`/`CanMatch` factory depending only on `CurrentAccountService` + `Router` (HR-PORTS-001). Make 3.1 pass.
- [x] 3.3 Export `permissionGuard` from `frontend/src/@aurora/modules/authentication/index.ts` (HR-BARRELS-001) and confirm it is reachable via the `@aurora` barrel.

## 4. IAM adapter — populate permissions (app-side consumer)

- [x] 4.1 (TEST) Add a failing spec for `CurrentAccountIamAdapter`: on a resolved `iamMeAccount` with `dPermissions.all`, `permissions` mirrors that array and `permissionsLoaded` flips true; on a failed query, `permissions` stays empty and `permissionsLoaded` still flips true (best-effort). Runner: `pnpm --filter aurora-front test` scoped to the adapter spec.
- [x] 4.2 Add `dPermissions` to the `meAccountQuery` selection in `frontend/src/app/domains/admin/bounded-contexts/iam/account/data-access/account.graphql.ts` (the field is already exposed on the GraphQL `IamAccount` type — no backend change).
- [x] 4.3 Implement permission population in `frontend/src/app/domains/admin/bounded-contexts/iam/account/data-access/current-account.adapter.ts`: read `iamMeAccount.dPermissions.all` into `permissions`, flip `permissionsLoaded` on settle; narrow `dPermissions.all` to `string[]` with a localized guard (NO `as unknown as` — HR-ACL-001). Make 4.1 pass.

## 5. Navigation metadata + sidebar filtering (app-side)

- [x] 5.1 Add `permission?: string` to `NavItem` and `NavSubItem` in `frontend/src/app/domains/admin/layout/sidebar/types.ts` (backwards compatible — untagged entries always visible).
- [x] 5.2 (TEST) Add a failing spec for the permission-aware nav filtering (the pure function/`computed` that maps items + permission set → visible items), table-driven over design D5: untagged-always-visible; tagged-visible-only-if-held; group hidden when its permission is absent; group hidden when held but all children filtered out; group shown with only its permitted children; nothing permission-dependent rendered while `permissionsLoaded` is false. Each row must fail if the corresponding branch is inverted.
- [x] 5.3 Implement readiness-gated, permission-aware filtering in the sidebar (`frontend/src/app/domains/admin/layout/sidebar/app-sidebar.ts`, and `nav-main.ts` if the filtering helper lands there): derive visible nav with a `computed()` over the translated items and the session `permissions()` + `permissionsLoaded()` (design D4, D5). Make 5.2 pass.

## 6. HUB consumer wiring (generated files — edit in place, HR-CODEGEN-001; NO TDD over regenerable output)

- [x] 6.1 In `frontend/src/app/domains/admin/bounded-contexts/hub/hub.navigation.ts` (`@aurora-catalyst-generated`), add `permission: 'hub.access'` on the Hub group, `hub.dashboard.access` on the Dashboard child, `hub.app.get` on the Apps child. Keep the generated header.
- [x] 6.2 In `frontend/src/app/domains/admin/bounded-contexts/hub/hub.routes.ts` (`@aurora-catalyst-generated`), guard the `dashboard` route with `permissionGuard('hub.dashboard.access')` and the `app` route with `permissionGuard('hub.app.get')` (import `permissionGuard` from `@aurora`). Keep the generated header.

## 7. Verification gates (FRESH context — NOT the implementer)

- [x] 7.1 Run the full scoped frontend test suite for the change (`pnpm --filter aurora-front test`) and confirm all new specs pass; confirm each new test fails when its target logic is broken (test-quality check, not just presence).
- [x] 7.2 `/security-review` over the change diff in FRESH context — result: SECURE. Layer confirmed UX/defense-in-depth only; no permission widening, no IAM coupling leak into `@aurora`, no replacement of server `@Auth` boundary. One INFO doc fix applied.
- [x] 7.3 `/code-review` over the change diff in FRESH context — result: SHIP. Confirmed findings fixed; implementation committed at 1976d17.

## 8. Follow-up flags (no action this change — documented for the backlog)

- [x] 8.1 Record the `aurora-catalyst-cli` backlog item (design D6): teach the `*.navigation.ts` / `*.routes.ts` `.eta` templates to emit `permission` metadata and route guards from the schema, so the next `catalyst generate --force` reconciles the hand-added HUB gating instead of dropping it. (Note for the next regen, not implemented here.)
- [x] 8.2 Record the follow-up to tag iam / o-auth nav items and routes with their permissions (out of scope this change).

## 9. Archive

- [x] 9.1 Archived to `openspec/changes/archive/2026-06-11-add-permission-gated-navigation` on 2026-06-11. Delta specs synced to main specs.
