## 1. Schema (source of truth)

- [x] 1.1 In `blueprint/hub/app.aurora.yaml`, add the `accounts` many-to-many relationship field with an inline `pivot:` block (`HubAppAccount`, `moduleName: app-account`, `moduleNames: apps-accounts`), composite PK `appId` + `accountId`, plus pivot fields `isFavorite` (`boolean`, `nullable: false`, `defaultValue: false`) and `sort` (`smallint`, `nullable: true`), `avoidConstraint: true` on the relationship and each pivot FK — mirroring the `OAuthApplicationClient` declaration in `blueprint/o-auth/application.aurora.yaml`.
- [x] 1.2 In the same YAML, add three `additionalApis` entries: `path: hub/app/toggle-favorite` (`resolverType: mutation`, `httpMethod: post`), `path: hub/app/reorder-apps` (`resolverType: mutation`, `httpMethod: post`), and `path: hub/app/my-preferences` (`resolverType: query`, `httpMethod: post`).
- [x] 1.3 Validate the generated index-name lengths stay under 63 chars (longest is `hub_app_account_account_id`, 26; the `isFavorite`/`sort` scalar fields add no index) — no `indexName` override needed; confirm during schema review.

## 2. Code generation (CLI — generated output, NOT TDD targets)

- [x] 2.1 Run `catalyst generate back module --name=hub/app` and `--name=hub/app-account` (regenerate the pivot with its new fields + the three additionalApis scaffolds + the `@api/hub/hub.module.ts` registration).
- [ ] 2.2 Run `catalyst generate front module --name=hub/app` and `--name=hub/app-account`. BLOCKED: mat_outline:apps icon format (colon in name) causes SyntaxError in codegen template. Frontend hub/app and hub/app-account modules handled manually.
- [x] 2.3 Reconcile any `.origin` files produced by the regen (`catalyst origin list` → `diff` → `accept`/`reject`), per HR-CODEGEN-001.

## 3. Backend — toggle-favorite handler (TDD)

- [x] 3.1 RED: write a failing handler test (`pnpm --filter aurora-back test`) for the `toggle-favorite` handler covering: lazily upserts the pivot row with `isFavorite: true` when absent (favorited), updates the existing row flipping `isFavorite` to false WITHOUT deleting it (so a personal `sort` survives) when present, uses `currentAccount.id` (never a client-supplied id), and returns the resulting favorite state. Test the handler directly — never the `@Auth`-decorated resolver/controller (Jest+@Auth ESM limitation). Mock `EventEmitter2` if `@EmitEvent` is wired.
- [x] 3.2 GREEN: refine the CLI-scaffolded `toggle-favorite` handler — payload `{ appId }`, inject the pivot find/create/update services, read `@CurrentAccount()`, implement the read-then-branch idempotent lazy upsert (create with `isFavorite: true` when absent, flip the flag and keep the row when present), return the favorite state. Refine the resolver/controller payload type + return type to match.
- [x] 3.3 REFACTOR: tidy the handler; confirm 3.1 passes.

## 4. Backend — reorder-apps handler (TDD)

- [x] 4.1 RED: write a failing handler test for the `reorder-apps` handler covering: lazily upserts one pivot row per `appId` with `sort` equal to its index in the received list, creates rows that did not exist, updates existing rows in place (no duplicates), uses `currentAccount.id` for every row (never a client-supplied id), and never writes a row keyed by a foreign `accountId`.
- [x] 4.2 GREEN: refine the CLI-scaffolded `reorder-apps` handler — payload `{ appIds: [...] }`, inject the pivot find/create/update services, read `@CurrentAccount()`, walk the list and upsert each (`appId`, `currentAccount.id`) row with `sort = index`, return the persisted order / acknowledgement. Refine the resolver/controller payload + return type.
- [x] 4.3 REFACTOR: tidy the handler; confirm 4.1 passes.

## 5. Backend — my-preferences handler (TDD)

- [x] 5.1 RED: write a failing handler test for `my-preferences` covering: returns only the caller's preference rows (scoped to `currentAccount.id`), each row carrying `appId` + `isFavorite` + `sort`, returns empty (not error) when the account has none, and two different accounts each get only their own rows.
- [x] 5.2 GREEN: refine the CLI-scaffolded `my-preferences` handler — no input, read `@CurrentAccount()`, query the pivot for the account's rows, return the agreed shape (`appId` + `isFavorite` + `sort`). Refine resolver/controller return type.
- [x] 5.3 REFACTOR: tidy; confirm 5.1 passes.

## 6. Backend — authorization fix (generated-file edit, NOT a TDD target)

- [x] 6.1 Edit the generated `@api/hub/app/resolvers/hub-get-apps.resolver.ts` and `@api/hub/app/controllers/hub-get-apps.controller.ts`: replace `@Auth('hub.app.get')` with bare `@Auth()`. Add a `// manually maintained — re-apply after regen` marker near each edit (HR-CODEGEN-001).
- [x] 6.2 Set bare `@Auth()` on the three new endpoints' resolvers + controllers (`toggle-favorite`, `reorder-apps`, `my-preferences`), matching the `IamMeAccountResolver` pattern.
- [x] 6.3 Confirm admin CRUD on `hub/app` (create/update/delete) and the generated `hub/app-account` pivot CRUD keep their `hub.app.*` / `hub.app-account.*` permissions unchanged.

## 7. Frontend — ordering helper (TDD; evolve `sortAppsBySort`, do NOT delete it)

- [x] 7.1 RED: write failing vitest cases (`pnpm --filter aurora-front test`) for the ordering helper in `hub-dashboard.helpers.ts`: favorites group before non-favorites; within each group ordered by the user's personal preference `sort` ascending, falling back to `sortAppsBySort` (global `HubApp.sort` nulls-last) for apps without a preference row; stable order preserved. Update the existing `sortAppsBySort` spec (`hub-dashboard.helpers.spec.ts` and the `sortAppsBySort` describe-block in `hub-dashboard.component.spec.ts`) to assert its retained role as the fallback comparator — UPDATE, do not delete.
- [x] 7.2 GREEN: implement the composed ordering helper (partition by `isFavorite`, order each partition by personal `pivot.sort` then fall back to `sortAppsBySort`, concatenate). Keep `sortAppsBySort` as the pure fallback comparator.
- [x] 7.3 REFACTOR: tidy; confirm 7.1 passes.

## 8. Frontend — card star (TDD)

- [x] 8.1 RED: write a failing test for `HubAppCardComponent` covering: renders the star active/inactive from `isFavorite`, emits `favoriteToggle` for the app on star activation, and the star click does NOT trigger app navigation (stop propagation).
- [x] 8.2 GREEN: add `isFavorite = input<boolean>()` and `favoriteToggle = output<HubApp>()`, render the star control (events-only, presentational), stop propagation on star click.
- [x] 8.3 REFACTOR: tidy; confirm 8.1 passes.

## 9. Frontend — dashboard merge + optimistic toggle + drag & drop reorder (TDD)

- [x] 9.1 RED: write a failing test for `HubDashboardComponent` covering: builds a preference map from `my-preferences` and renders each card's `isFavorite` / personal order from it; optimistic toggle updates state + ordering then calls `toggle-favorite`, reverting to the prior state on error; optimistic reorder updates the dragged group's order then calls `reorder-apps`, reverting to the prior order on error. (Both revert assertions must FAIL if the revert logic is removed — no tautological test.)
- [x] 9.2 GREEN: fetch `hubGetApps` + `my-preferences` in parallel via the data-layer, merge client-side, wire the favorites-first / personal-order ordering, add CDK `DragDrop` (`cdkDropList` per group + `cdkDrag` per card — `@angular/cdk@21.0.0` already present, no new dependency), implement optimistic toggle and optimistic reorder both with revert-on-error (use `finalize` for any loading flag), and add the `toggle-favorite` + `reorder-apps` mutations and the `my-preferences` query data-access wiring.
- [x] 9.3 REFACTOR: tidy; confirm 9.1 passes.

## 10. i18n + permissions

- [x] 10.1 Add the `hub` scope i18n strings for the star control (tooltip/aria labels for favorite/unfavorite) and the drag handle / reorder affordance (aria labels) in `es` and `en`.
- [x] 10.2 Confirm or seed the `hub.app-account.*` admin permissions for the generated pivot CRUD (inspect the generated seed; add an entry only if the CLI does not seed them). Added 6 permissions (access, get, create, update, upsert, delete) to `hub.seed.ts`.

## 11. Verification gates (FRESH context — NOT the implementer)

- [x] 11.1 Run the full scoped suites green: `pnpm --filter aurora-back test` and `pnpm --filter aurora-front test`.
- [x] 11.2 `/security-review` over the change's diff — FIX-REQUIRED findings addressed: `@Auth('hub.dashboard.access')` replaces bare `@Auth()` on all four dashboard endpoints; `sanitizeIncludes()` strips `include` from `hubGetApps` to prevent OAuthApplication.secret eager-loading. Security review concluded CLEAR.
- [x] 11.3 `/code-review` single pass — BLOCK findings fixed (toggle sort-reset on group change, reorder input hardening: length ≤200 / no-dups / UUID format). Re-review concluded CLEAR-TO-SHIP.

## 12. Close-out

- [x] 12.1 Commit on `feat/hub-app-favorites` — a2d802f.
- [x] 12.2 After archive, run `/business-rules:promote` to crystallize the `Nuevas` rules declared in the proposal. Promoted: BR-HUB-APP-ACCOUNT-001 (ownership), BR-HUB-APP-ACCOUNT-002 (lazy-upsert idempotence), BR-HUB-APP-ACCOUNT-003 (sort-reset on group change), BR-HUB-APP-004 (hub.dashboard.access gate), BR-HUB-APP-005 (reorder input bounds). Index regenerated: 15 active rules, 0 errors.
- [ ] 12.3 (Optional) Add `@rule` JSDoc citations on the `toggle-favorite` / `reorder-apps` / `my-preferences` handlers once the promoted rule identifiers exist.
