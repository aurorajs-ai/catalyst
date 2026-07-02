<!--
TDD IS ACTIVE for the HAND-WRITTEN logic in this change (Complex tier). Follow
superpowers:test-driven-development (red → green → refactor): write the FAILING
test first, see it fail, THEN the implementation.

TDD applies to: the catalog handler eager-load (assert category.color reaches the
response), the seed category-resolution + idempotency, and the search-fix
reactivity (assert filtering by text reduces the list).

TDD does NOT apply to: CLI-generated scaffolds (@aurora-catalyst-generated headers
for the report-category CRUD), nor to pure template/CSS refinements (collapse
animation, HoverCard trigger move, full-height column) — do NOT fabricate TDD
theater for CSS.

Test runners (scope each to the file under test, NOT the whole suite):
  Backend:  pnpm --filter aurora-back test -- <spec-file>
  Frontend: pnpm --filter aurora-front test -- <spec-file>

Gates (fresh context, before commit/PR):
  - /security-review — NOT REQUIRED. Security surface untouched: report-category
    is generated CRUD with standard @Auth guards; no new raw SQL (eager-load uses
    Sequelize `include`); no secrets; the search fix is frontend-only. Assessed and
    excluded in proposal/design; do not run it as ceremony.
  - judgment-day — REQUIRED (Complex tier): dual review, fresh context, before PR.
-->

## Phase 1 — Schema + codegen (`cliter` → generated CRUD)

> Delivers the `report-category` aggregate and the `report.categoryId` FK.
> Schema-first: YAML is the source of truth; code follows from `catalyst generate`.

### 1. YAML schema — new aggregate + FK, drop the string

- [x] 1.1 Create `cliter/reporting/report-category.aurora.yaml` — new managed aggregate:
  - `id` (type `id`, primaryKey, no length), `rowId` (bigint, autoIncrement, unique).
  - `name` — `varchar`, `nullable: false`, description explaining it is the grouping unit of the catalog.
  - `color` — `varchar`, `maxLength: 8`, `nullable: false`, `widget: { type: color-picker }` (calcs `hub/app.aurora.yaml`; NO `color` type exists in Aurora).
  - `reports` — inverse `type: relationship` one-to-many to `Report` (`modulePath: reporting/report`, `key: categoryId`) — navigation only, NO FK on the parent side.
  - `createdAt` / `updatedAt` / `deletedAt` (dateTime, nullable).
  - `front`: sensible `detailMode` + a `solidIcon`/`outlineIcon` for the sidebar entry.
- [x] 1.2 Edit `cliter/reporting/report.aurora.yaml`:
  - REMOVE the `category` (varchar, maxLength 64) field.
  - ADD `categoryId` — `type: id`, `nullable: false`, `index: index`, with `relationship: { type: many-to-one, field: category, relationshipName: reports, aggregateName: ReportingReportCategory, modulePath: reporting/report-category, key: id }`. Verify the generated index name length (`reporting_report_category_id`) is under 63 chars.
- [x] 1.3 Update `cliter/reporting/CONTEXT.md` — document the new `report-category` aggregate, the `categoryId` FK, the declared BR-REPORT-CATEGORY rules, and the OPERATOR NOTE (D2): in dev, drop the local `reporting` tables once so `sync({ alter: true })` recreates them with the FK. State explicitly: NO data migration (pre-production reseed).

### 2. Generate the scaffold

- [x] 2.1 Run `catalyst generate reporting` (backend + frontend). This scaffolds `report-category` CRUD under `backend/src/@app/reporting/report-category/**`, `backend/src/@api/reporting/report-category/**`, and `frontend/src/app/domains/admin/bounded-contexts/reporting/report-category/**`; regenerates `report` and `backend/src/@api/graphql.ts` (adds `ReportingReportCategory`, `report.categoryId`, `report.category` relation; removes the `report.category: String!` scalar).
  - TDD does NOT apply to generated scaffolds.
- [x] 2.2 Reconcile any `.origin` files (`catalyst origin list --json`, then `diff`): preserve the hand-written catalog handler and seed (Phase 2); adopt template improvements only where no hand-written hunk collides. Verify the generated `reporting.module.ts` registers `report-category` via barrel-and-spread (HR-MODULES-001).

---

## Phase 2 — Hand-written backend: color on the wire + reseed

> Delivers the eager-load and the category-aware seed. TDD ACTIVE (real logic).
> Depends on Phase 1 (generated types + FK).

### 3. Catalog handler — eager-load the category relation

- [x] 3.1 [TEST] Write a failing test for the catalog handler asserting the response carries `category.color` for each report (the eager-load `include` is present). Guard the project gotcha: GraphQL field selection alone does not trigger eager-load.
  - Test file: `backend/src/@app/reporting/report/application/get-reporting-catalog/reporting-get-reporting-catalog-report.handler.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- reporting-get-reporting-catalog-report.handler.spec.ts`
- [x] 3.2 [IMPL] Edit `reporting-get-reporting-catalog-report.handler.ts` (generated, `.origin` reconciles): add an explicit Sequelize `include` for the `category` relation so `category.color` reaches the wire. Grouping logic otherwise unchanged. Use canonical `@api/graphql` types (HR-ACL-001; no double cast).

### 4. Seed — categories first, then resolve report category to FK

- [x] 4.1 [TEST] Write failing tests for the reseed:
  - After seeding, the palette categories (§7) and the IAM category exist as `report-category` rows (spec scenario: "Category rows exist after a fresh reseed").
  - The seeded system report whose cube category is "IAM" has its `categoryId` set to the IAM category id, not a string (spec scenario: "Seeded report resolves its category to a FK").
  - Running the seed twice creates no duplicates and throws no error (spec scenario: "Reseed is idempotent").
  - Test file: `backend/src/@app/reporting/report/infrastructure/seeds/reporting-system-reports.seed.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- reporting-system-reports.seed.spec.ts`
- [x] 4.2 [IMPL] Edit `reporting-system-reports.seed.ts` (generated, `.origin` reconciles):
  - Seed `report-category` rows first: Ventas `#f97316`, Finanzas `#16a34a`, RRHH `#8b5cf6`, Operaciones `#3b82f6`, Marketing `#ec4899`, System/generic `#71717a`, and IAM (color per Open Question — default `#71717a` or an assigned tone). Idempotent upsert by `name` (BR-REPORT-CATEGORY: name unique).
  - Replace the current `category: cube.category ?? 'System'` with a lookup that resolves the cube's category NAME to the seeded `categoryId` UUID, then set `categoryId` on the report.
  - `report-cube.types.ts` `ReportCube.category?: string` stays the logical NAME; the seed resolves it to the FK (no type change to the cube).

---

## Phase 3 — Frontend refinements (catalog + viewer + shared header)

> Delivers the six UI refinements. TDD only where there is real logic (search fix,
> color-from-wire); template/CSS refinements are NOT TDD'd.

### 5. Search fix — `query` string → signal (bug: filter never re-runs)

- [x] 5.1 [TEST] Write a failing test asserting that setting the search query filters the report list (typing text reduces `filteredReports` to matching reports; clearing restores). This is real reactivity logic.
  - Test file: `frontend/src/app/domains/admin/bounded-contexts/reporting/report-catalog/report-catalog.component.spec.ts`
  - Runner: `pnpm --filter aurora-front test -- report-catalog.component.spec.ts`
- [x] 5.2 [IMPL] In `report-catalog.component.ts`: change `protected query = ''` to `protected query = signal('')`; update the `[(ngModel)]` binding (or use `[ngModel]`+`(ngModelChange)` calling `query.set(...)`); make `filteredReports` read `this.query()`. Targeted fix only — no debounce, no generic search pipe (YAGNI, solution mode).

### 6. Category color from the wire (not the hardcoded map)

- [x] 6.1 [TEST] Write a failing test asserting `categoryColor(...)` / the icon tint uses the `color` carried by each report's category (from the wire), not the `CATEGORY_COLORS` map. (Extend the catalog component spec or a small util spec.)
  - Runner: `pnpm --filter aurora-front test -- report-catalog.component.spec.ts`
- [x] 6.2 [IMPL] In `report-catalog.component.ts` (and `report-viewer.types.ts`): drive `categoryColor` from the category `color` on each report; icon background = `color + '21'` (13% alpha), glyph `lucideBarChart2`; paint the catalog dot per report with its category color (today only on group headers). Keep `CATEGORY_COLORS` as a fallback (or remove per Open Question); keep `FAVORITES_COLOR`.

### 7. Catalog collapse — smooth animation without the reflow gotcha

- [x] 7.1 [IMPL] In `report-catalog.component.ts` template: wrap master+detail in a CSS grid and animate `grid-template-columns` (376px 1fr ↔ 54px 1fr) toggled by `collapsed()` (design D6). Do NOT put `transition` on `width`, and NOT on theme-variable-dependent properties (handoff §2.4). Keep `min-width`/`max-width` so the flex/grid item can shrink. Inner panel `overflow: hidden` to clip during the animation. Pure template/CSS — NO TDD.

### 8. HoverCard on the icon only; full-height left column

- [x] 8.1 [IMPL] Move `hlmHoverCardTrigger` from the whole-row button (lines ~249/336) onto the report ICON element only, so the description popover appears only on icon hover. Keep openDelay ~320ms / closeDelay ~160ms and the popover content. Template change — NO TDD.
- [x] 8.2 [IMPL] Make the catalog left column always occupy the full available height (`h-full` / `min-h-0` down the flex/grid chain; list scrolls with `overflow-y: auto`) in every state. CSS — NO TDD.

### 9. `report-category` detail form — reuse the color picker

- [x] 9.1 [IMPL] In the generated `report-category` detail/form, wire the `color` field to the existing `<au-color-picker>` (`frontend/src/@aurora/components/color-picker/color-picker.component.ts`, `selector` variant). It is NOT a CVA — wire via `[value]`+`(valueChange)` or Signal Forms `[formField]`. If codegen already emits `color-picker` from the widget, verify it; otherwise a targeted edit of the generated detail (`.origin` reconciles).

### 10. Table header polish — shared `au-sort-button` (GLOBAL change, verify Roles)

- [x] 10.1 [IMPL] In `frontend/src/@aurora/components/data-table/components/sort-button.component.ts`: replace `lucideArrowUpDown` with the double-chevron `chevrons-up-down`; apply the side rule — icon to the RIGHT of a left-aligned label for dimensions, icon to the LEFT of a right-aligned label for measures (align input drives it); ensure measures use `tabular-nums` (handoff §4). Update the `provideIcons` set accordingly.
  - GLOBAL change (design D5): affects Roles and every table using `au-sort-button`. Do NOT break the existing DOM test `data-table.component.spec.ts` (`!justify-end` when align right).
- [x] 10.2 VERIFY Roles still looks correct after the header change (visual check + `pnpm --filter aurora-front test -- data-table.component.spec.ts` stays green). If the double-chevron breaks the Roles look, escalate the scoped-variant fallback (design D5) instead of forcing the global change.

### 11. i18n labels for `report-category`

- [x] 11.1 [IMPL] Add `report-category` labels (aggregate name, `name`, `color`, `No<Categories>Found`, etc.) to `frontend/public/i18n/reporting/es.json` and `en.json`, matching the existing `reporting` scope conventions.

---

## Phase 4 — Verification gate + archive + rule crystallization

### 12. Complex-tier verification gate — `judgment-day` (fresh context, dual review)

- [x] 12.1 Run `judgment-day` (dual review, fresh context, blind) over the full diff:
  - Reviewer A: correctness + architecture — FK relation shape (child declares FK, parent inverse only), eager-load `include` present, seed FK resolution + idempotency, HR-CODEGEN-001 / HR-MODULES-001 / HR-ACL-001 compliance, global sort-button change does not regress Roles.
  - Reviewer B: test quality — for each new test (handler eager-load, seed, search-fix, color-from-wire), ask "would this test FAIL if I broke the logic it covers?"; flag tautological tests (e.g. a search test that passes regardless of the signal fix).
  - Fix ALL confirmed findings before the PR merge.
  - (Security-review is intentionally NOT part of this gate — surface untouched; see header.)

### 13. Archive + business-rules crystallization

- [x] 13.1 After implementation and gates pass, run `/opsx:archive` for this change.
- [x] 13.2 Run `/business-rules:promote` to crystallize the declared rules:
  - `BR-REPORT-CATEGORY` in `reporting/report-category` — color MUST be a valid `#rrggbb` hex.
  - `BR-REPORT-CATEGORY` in `reporting/report-category` — category `name` MUST be unique.
  - Scaffolds created in `cliter/reporting/business-rules/report-category.md` with `state: proposed` and `[VERIFICAR]` markers; human fills the body and sets `state: active`.
