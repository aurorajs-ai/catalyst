# Tasks — Launchpad as a unified personalizable space

Tier: **Complex**. TDD is MANDATORY for hand-written logic (backend save handler,
frontend reorder/placement/keyboard helpers). Gates encoded below: security
review (account-scoped persistence + new mutation) BEFORE the verification gate;
`judgment-day` dual review as the verification gate.

Test commands: backend `pnpm --filter aurora-back test` (scope to the touched
spec); frontend `pnpm --filter aurora-front test` (scope to the touched spec).

Slicing note (review workload): keep this under the 400-line PR budget by
delivering as chained slices — Slice 1 (schema + backend save) and Slice 2
(frontend wiring + keyboard) are independently shippable. `sdd-tasks` should
forecast and confirm the delivery strategy before apply.

## 1. Schema + regeneration (backend, CLI-driven)

- [x] 1.1 In the `hub-app-account` pivot block
      (`aggregateProperties.pivot.aggregateProperties`) of
      `blueprint/hub/app.aurora.yaml`: REMOVE the `sort` field and ADD nullable
      SMALLINT `x` and `y`, with descriptions explaining WHY (`(x, y)` is the
      sole canonical desktop position for this account — favorite: `y=0`, `x` =
      dock order; non-favorite: free 2D; null = unplaced, flow fallback). Use the
      `catalyst-schema` conventions.
- [x] 1.2 Regenerate the hub `app` + `app-account` artifacts:
      `catalyst generate back module --name=hub/app --force` (model,
      field-schema, DTOs, GraphQL types). The regenerated model loses `sort` and
      gains `x`/`y`. Reconcile any `.origin` conflicts on the hand-written handler
      bodies (HR-CODEGEN-001).
- [x] 1.3 Verify the regenerated
      `hub-sequelize-app-account.model.ts` carries `x` and `y` columns, NO longer
      declares `sort`, and the generated field-schema matches.
- [x] 1.4 DB schema change — dev-only drop+recreate (there are NO production
      deployments). The change both removes a column (`sort`) and adds two
      (`x`, `y`); `sync({ alter: true })` does NOT drop columns, so an alter is
      insufficient. Procedure: after regen, the developer manually exports the
      existing `hub_app_account` data and adapts it (mapping any old `sort`
      ordering into `x`/`y` as desired), DROPs the `hub_app_account` table, and
      lets Sequelize `sync` recreate it cleanly on next boot. The export/adapt is
      manual — NOT scripted. Record the procedure in the change's dev notes. No
      production ALTER and no production operational risk apply.

## 2. Backend — `saveMyLaunchpadLayout` mutation (TDD)

- [x] 2.1 In `blueprint/hub/app.aurora.yaml` `additionalApis`: REMOVE the
      `hub/app/reorder-apps` entry (the order-only mutation is superseded; `sort`
      no longer exists) and ADD `hub/app/save-my-launchpad-layout`
      (`resolverType: mutation`, `httpMethod: post`). Regenerate to scaffold the
      new controller + resolver + handler shells and drop the old reorder
      controller/resolver/handler scaffolds (HR-MODULES-001: registers via the
      generated `hub.module.ts` barrel-and-spread, no shadow module). Delete the
      now-orphaned hand-written `@app/hub/app/application/reorder-apps/` handler +
      spec.
- [x] 2.2 (RED) Write the failing handler spec
      `hub-save-my-launchpad-layout-app.handler.spec.ts` mirroring
      `dashboard-save-my-layout-layout.handler.spec.ts`: account-scoped resolution
      from `@CurrentAccount()`, full-replace upsert, DoS cap, smallint range,
      UUID format, duplicate rejection, and the BR-HUB-APP-ACCOUNT-001 isolation
      case (injected foreign `accountId` ignored). Mock `EventEmitter2` if any
      decorated sub-handler is invoked (catalyst-backend-testing gotcha).
- [x] 2.3 (GREEN) Implement the hand-written handler body under
      `@app/hub/app/application/save-my-launchpad-layout/`: resolve `accountId`
      from the principal only; cap entries; per-entry validation (UUID, smallint
      `x`/`y` or null, no duplicates); lazy upsert per `(appId, accountId)` via the
      existing `HubFindAppAccountByIdService` / `HubCreateAppAccountService` /
      `HubUpdateAppAccountByIdService`, writing `{ isFavorite, x, y }`. Add the
      `MANUALLY MAINTAINED — re-apply after regen` header. No `as unknown as`
      (HR-ACL-001).
- [x] 2.4 (REFACTOR) Extract pure guards (entry validation, range checks) into
      testable helpers per the dashboard precedent; keep the handler thin.
- [x] 2.5 Update the `my-preferences` handler + its return type
      (`HubAppPreference`): DROP `sort`, ADD `x` and `y`; update
      `hub-my-preferences-app.handler.spec.ts` to assert `x`/`y` are returned and
      `sort` is gone.

## 3. Backend — security gate (BEFORE verification)

- [x] 3.1 Run `/security-review` in fresh context over the backend diff (new
      mutation + account-scoped persistence): confirm IDOR hardening
      (`@CurrentAccount()` only), input guards (cap/range/UUID/duplicate), and
      that no client-supplied `accountId` can leak across accounts. Fix confirmed
      findings before proceeding. DONE — backend save handler reviewed and
      security-clean; account scoping resolved from `@CurrentAccount()` only,
      guards in place. The Decision 1 frontend pivot does NOT touch the backend,
      so this gate stands.

> **FRONTEND PIVOT (2026-06-25).** Sections 4 and 5 are REPLACED. The original
> tasks (two connected grids, `dock`/`grid-fixed` modes, `acceptWidgets`,
> `crossGridDrop`, scroll-fade, cross-grid wiring) were implemented and then
> EMPIRICALLY REFUTED — cross-grid drag does not work on live gridstack instances
> (see design.md Decision 1-REFUTED). The chosen frontend architecture is now ONE
> UNIFIED gridstack canvas with a top favorites band + divider, where `isFavorite`
> is derived from a tile's drop position (design.md Decision 1). The prior
> two-grids frontend work below — `dock`/`grid-fixed` modes, the scroll/edge-fade
> dock, the `acceptWidgets` input, the `crossGridDrop` output, and the
> connected-grid wiring — is to be REMOVED / SUPERSEDED. The BACKEND (sections 1–3)
> is UNAFFECTED, DONE, and security-clean — do NOT touch it. The
> `saveMyLaunchpadLayout` contract (`{ appId, isFavorite, x, y }[]`) is unchanged.
> TRADEOFF accepted by the user: the favorites horizontal scroll dock (with
> edge-fade) is dropped; favorites become the top rows of the unified 2D grid.

## 4. Frontend — two independent grids + keyboard (Framework mode, TDD)

> **FINAL ARCHITECTURE (2026-06-25).** The unified single-canvas approach (one grid
> + locked divider) was ABANDONED after empirical test: one engine cannot isolate the
> two zones — a drop on an occupied favorites cell pushes the displaced tile DOWN across
> the divider. We use TWO INDEPENDENT `AuDashboardGrid` instances with NO cross-grid drag
> (essentially the previously-working two-grid version + `(x, y)` persistence). The star
> toggle is the only zone transfer. `AuDashboardGrid` is restored to its HEAD two-grid form
> (`dock` + `grid-fixed` modes, `float:false`); the divider/locked-widget/`float:true` work
> from the interim rounds is reverted.

- [x] 4.0 Restore `AuDashboardGrid` to the clean two-grid base (HEAD): `mode` =
      `'grid' | 'grid-fixed' | 'dock'`; `dock` = single-row horizontal strip
      (`buildDockPacking`/`applyDockWidth`), `grid-fixed` = 2D `float:false`. No
      `acceptWidgets`, no `crossGridDrop`, no `floatMode`, no locked-divider /
      `repositionLockedItem` / `lockAttrs` — all interim additions reverted.
- [x] 4.1 Favorites grid = `mode="dock"` (single horizontal row, `overflow-x-auto`
      + `auScrollFade` edge-fade); all-apps grid = `mode="grid-fixed"` 2D,
      `float:false` (gravity, NO empty space above a tile). Both reuse `hub-app-card`
      and read stored `(x, y)` via `placeAppsFromPreferences`.
- [x] 4.2 (RED→GREEN) Keyboard reorder WITHIN each grid (no zone crossing):
      focusable grip (`role`/`tabindex`/`aria-label`), Enter/Space grab, arrow move
      (dock = left/right only; apps = 2D), Esc cancel, commit; `aria-live`
      announcements. Pure move/cancel/commit state machine extracted to
      `hub-launchpad-keyboard.helpers.ts` and unit-tested first. Keyboard `cols`
      sourced from the grid's actual column count (dock item count; apps
      `dockColsForViewport`), not the total app count.
- [x] 4.3 `dashboard-grid.component.spec.ts` restored to the HEAD two-grid pure-helper
      specs (`buildDockPacking`, `sortByRowMajor`, responsive/edit-gate). Engine-level
      drag remains untestable in JSDOM; the keyboard state-machine tests live with the
      launchpad helpers.

## 5. Frontend — launchpad page: two-grid wiring (Solution mode, TDD on helpers)

- [x] 5.1 `launchpad.graphql.ts`: `saveMyLaunchpadLayout` mutation + `myPreferencesQuery`
      selecting `x`/`y`. No `reorderApps` document.
- [x] 5.2 Render TWO `AuDashboardGrid` instances in `hub-launchpad.component.ts`: a
      favorites dock (top) and an all-apps grid (bottom), each placed from stored
      `(x, y)` via `placeAppsFromPreferences` (null → flow fallback within the group).
      No divider widget. Placement is a PURE computed — no side-effect writes.
- [x] 5.3 (RED→GREEN) `hub-launchpad.helpers.ts`: two-grid model —
      `placeAppsFromPreferences(apps, prefs, 'favorites'|'others')` and
      `buildSaveMyLaunchpadLayoutPayload(dockGeometry, othersGeometry)` (favorites
      `isFavorite:true`, others `isFavorite:false`, carrying `(x, y)`). Unit-tested
      first, including a both-groups payload + order/position round-trip test.
- [x] 5.4 Route BOTH pointer drag (each grid's `layoutChange`) and the keyboard commit
      through ONE `saveMyLaunchpadLayout` path built from BOTH grids' live layouts,
      optimistic update + revert-on-error. Zone transfer is the star toggle only. No
      `reorderApps`/`sort` bookkeeping.
- [ ] 5.5 Verify (manual/E2E): drag reorders within each grid; star toggles a card
      between dock and all-apps; both grids persist exact `(x, y)`; reload reproduces
      the saved layout at desktop; the all-apps grid has no gaps above tiles
      (float:false); no `sort` / `crossGridDrop` / unified-canvas references remain.
- [x] 5.6 i18n: announcement/aria-label strings (favorites, all-apps, move/grab/commit)
      present in the `hub` scope (en.json + es.json); no stale dock-specific strings.

## 6. Frontend — security gate (if applicable)

- [ ] 6.1 Security surface analysis: the frontend diff consumes the already-reviewed
      `hubSaveMyLaunchpadLayout` mutation (account-scoped server-side, reviewed in
      task 3.1 gate). No new auth/secret/upload/raw-query handling introduced. Both
      the pointer drag and the keyboard path call the SAME already-reviewed mutation
      — the unified-canvas pivot does not add any new surface (`isFavorite` is
      derived client-side but re-validated server-side; the handler is the sole
      authority). Security gate skipped per the gate condition (surface untouched by
      frontend). Re-confirm after the section 4–5 rework lands.

## 7. Verification gate (Complex tier) + accessibility

- [ ] 7.1 Run `judgment-day` dual review in fresh context over the full diff
      (backend + the REWORKED unified-canvas frontend). The review MUST judge test
      quality (would each new test fail if its logic broke?), the IDOR posture, the
      group-from-position derivation correctness (a tile's `isFavorite` matches its
      band), and the keyboard interaction completeness. Fix confirmed findings.
      NOTE: the two prior adversarial reviews already confirmed the refuted
      two-grid persistence defect (design.md Decision 1-REFUTED); this gate reviews
      the unified-canvas replacement, not the abandoned approach.
- [ ] 7.2 Accessibility check: AXE pass on the launchpad, keyboard-only walkthrough
      of grab/move/cross-group/cancel/commit, and `aria-live` announcement
      verification (WCAG 2.1.1).
- [ ] 7.3 Build gates green: `pnpm --filter aurora-back build` and
      `pnpm --filter aurora-front build`; scoped test suites pass.

## 8. Post-archive follow-up

- [ ] 8.1 After `/opsx:archive`, run `/business-rules:promote` to reconcile the
      catalog with the `sort` removal:
      - BR-HUB-APP-ACCOUNT-003 (sort-reset-on-toggle) is OBSOLETE — DEROGATE it
        (and re-create with a new id only if the `(x, y)`-on-toggle composition
        warrants a fresh rule).
      - BR-HUB-APP-ACCOUNT-001 and BR-HUB-APP-ACCOUNT-002 — refresh
        Implementa/Tests pointers that cite the removed `reorder-apps` handler and
        `sort` to point at `save-my-launchpad-layout` and `(x, y)`.
      - Any other rule wording referencing `sort` or `reorder-apps` (e.g. the
        reorder input-bounds pointer in `app.md`) — reconcile at the same time.
