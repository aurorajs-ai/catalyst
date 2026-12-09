## 1. Engine contract (`@aurora/modules/report-engine`) — TDD, sequential

- [x] 1.1 **[TDD-exempt, type-only]** Edit `backend/src/@aurora/modules/report-engine/report-cube.types.ts:303` —
      drop the `?` from `systemReports?: CubeSystemReport[]` (now required). Update the field JSDoc
      (lines ~292-302) to state the field is required and remove the "falls back to the minimal
      auto-generated instance" sentence. Soften the `displayName`/`category`/`description` doc
      references to `ReportingSystemReportsSeeder` / "Auto-seeded" (lines ~220-236) since the minimal
      fallback no longer exists. **Design ref:** D4.

- [x] 1.2 **[RED]** In `backend/src/@aurora/modules/report-engine/report-cube.validator.spec.ts`
      (co-located, create if absent), add a failing test asserting that
      `validateCubeRegistration`/`validateSystemReports` **throws** for a cube with `systemReports: []`
      or omitted, with the D3 message (`"does not declare any systemReports"` /
      `BR-REPORT: system-report-required`); and a passing-case test that a cube with ≥1 valid
      `systemReports` entry does not throw. Run and confirm RED.
      Runner: `pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/report-cube.validator`.
      **Design ref:** D3, D8.1.

- [x] 1.3 **[GREEN]** Edit `backend/src/@aurora/modules/report-engine/report-cube.validator.ts:47-50`
      — flip the early-return in `validateSystemReports` to a `throw new Error(...)` with the exact
      message from D3 (cube key, BR-REPORT citation, remediation hint). Leave the rest of the function
      (duplicate-name guard, `validateReportSelection` + `checkCardinality` per instance) unchanged.
      Re-run 1.2's spec until GREEN. **Design ref:** D3.

## 2. Migrate the existing cube — sequential, depends on 1

- [x] 2.1 **[TDD-exempt, data literal — validated at boot by 1.3]** Edit
      `backend/src/@app/reporting/report/infrastructure/cubes/accounts-by-role.cube.ts` — add
      `systemReports: [{ name: 'Cuentas por rol', selection: { dimensions: ['role'], measures: ['total_accounts'] } }]`
      after `requiredPermissions` (or at the end of the object). Do **not** rename the instance —
      `name: 'Cuentas por rol'` must match today's fabricated minimal instance so the find-or-create
      key does not reset the row (and its favorites). **Design ref:** D6.
      **Verifies:** `tsc` now compiles (D4's required field would otherwise fail the build, since this
      is the only `*.cube.ts` in the repo).

## 3. Category seed data + seed service — TDD, can start in parallel with Section 1-2 (no shared files)

- [x] 3.1 **[TDD-exempt, generated data literal]** Edit `backend/src/@app/reporting/reporting.seed.ts`
      — add a new static `export const reportCategories = [...]` array inside a NEW
      `/* #region customizations */ ... /* #endregion customizations */` fence (mirroring the existing
      `permissions` customizations fence at lines 23-30). Each entry: fixed `id` (uuidv5 derived from
      the category name — same determinism convention as `boundedContexts`/`permissions`), `name`,
      `color` (sourced from today's `CATEGORY_PALETTE` in
      `report/infrastructure/seeds/reporting-system-reports.seed.ts`, before it is deleted in Section 5).
      **Design ref:** D2.

- [x] 3.2 **[RED]** Create
      `backend/src/@app/reporting/report-category/application/create/reporting-seed-report-categories.service.spec.ts`
      — failing test(s) mocking `ReportingSequelizeReportCategoryRepository` (`insert` as `jest.fn()`),
      asserting `seedAll(categories, options)` forwards to
      `repository.insert(categories, { insertOptions: options })`, AND — the load-bearing assertion —
      that the options passed by the caller/service are **INSERT-ONLY**
      (`{ ignoreDuplicates: true }`, NEVER `updateOnDuplicate`). Follow `catalyst-backend-testing`
      conventions (mock injected services, `jest.clearAllMocks()` in `beforeEach`). Confirm RED.
      Runner: `pnpm --filter aurora-back test -- src/@app/reporting/report-category/application/create/reporting-seed-report-categories.service`.
      **Design ref:** D2, D8.3.

- [x] 3.3 **[APPLY-TIME VERIFICATION — do before writing 3.4]** Inspect `RepositoryOptions`
      (`SequelizeCatalystRepository` / wherever the type is declared) to confirm it exposes
      `ignoreDuplicates`. If it does, GREEN implements `seedAll` as the plain pass-through in D2's
      snippet. If it does NOT expose `ignoreDuplicates`, GREEN must instead pre-filter the incoming
      `categories` array against existing category names (read via the repository) before calling
      `insert(...)` with no upsert options — **do not** fall back to `updateOnDuplicate` for
      categories under any circumstance (D2's ownership decision: categories are operator-editable,
      never boot-overwritten). Update 3.2's spec to match whichever branch applies, then re-run.
      **Design ref:** D2 note ("Apply must wire this via the repository's supported insert-only
      option... if `RepositoryOptions` does not expose it, pre-filter").

- [x] 3.4 **[GREEN]** Create
      `backend/src/@app/reporting/report-category/application/create/reporting-seed-report-categories.service.ts`
      — hand-written `@Injectable` `ReportingSeedReportCategoriesService`, injecting
      `ReportingSequelizeReportCategoryRepository`, exposing
      `async seedAll(categories, options): Promise<void>` per 3.3's confirmed branch. Re-run 3.2 until
      GREEN. **Design ref:** D2.

## 4. System-report loader service — TDD, depends on 1 (types) but independent of 2-3 for authoring

- [x] 4.1 **[RED]** Create
      `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.spec.ts` —
      failing tests, mocking the `AURORA_REPORT` cubes token and the injected reporting
      report/favorite services (per `catalyst-backend-testing` + the intra-BC DI pattern from D1),
      covering:
      - derive-and-upsert: for each cube's declared `systemReports` entry, find-or-create by
        `{ definitionKey, name, isSystem: true }` (idempotent — a second `load()` call does not
        duplicate rows);
      - orphan deletion of a row whose `definitionKey` no longer matches any registered cube;
      - name-based deletion of a row whose `name` is not in the expected set, **gated on cube
        convergence this boot** (a cube that failed to converge must not have its reports wiped);
      - **the load-bearing invariant**: for every deleted row, `deleteFavoriteService.main(...)` is
        called **BEFORE** `deleteReportService.main(...)` — assert call order explicitly (e.g. via
        `mockFn.mock.invocationCallOrder` or a shared spy array), because the favorites pivot FK is
        `constraints: false` (no DB cascade).
      Confirm RED. Runner:
      `pnpm --filter aurora-back test -- src/@app/reporting/shared/services/reporting-system-report-loader.service`.
      **Design ref:** D1, D5, D8.2.

- [x] 4.2 **[GREEN]** Create
      `backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.ts` — plain
      `@Injectable` `ReportingSystemReportLoaderService` (NO `OnApplicationBootstrap`), exposing
      `async load(categoryIdByName: Map<string, string>): Promise<void>`. Inject the `AURORA_REPORT`
      cubes token and the concrete `@app/reporting/report` + `@app/reporting/report-favorite` service
      classes directly (intra-BC DI, no `REPORTING_*` string-token indirection). Port the logic of
      the current `ReportingSystemReportsSeeder`
      (`report/infrastructure/seeds/reporting-system-reports.seed.ts`) EXCEPT category seeding:
      derive report rows from `cube.systemReports` (now always non-empty per D3/D4, no `&&` guard
      needed), upsert, and reconcile orphans preserving the favorites-first delete order verbatim
      (seed lines ~351-397). Drop `buildMinimalSelection`, `minimalInstanceName`, and the
      `systemReports`-empty branch of `seedCubeSystemReports`/`expectedSystemReportNames` (dead code
      once ≥1 is required). Re-run 4.1 until GREEN.
      **If a barrel import cycle surfaces** (memory "Barrel cycle metatype crash"), fall back to deep-file
      imports or reuse the existing `REPORTING_*` string tokens — a wiring detail, not a design change.
      **Design ref:** D1, D5.

## 5. Wire-up: generated seeder, module, deletions — sequential, depends on 3 and 4

- [x] 5.1 **[TDD-exempt, generated file, region-fenced]** Edit `backend/src/@api/reporting/reporting.module.ts`
      — register `ReportingSeedReportCategoriesService` and `ReportingSystemReportLoaderService` as
      providers (region-fenced, e.g. inside/near the existing "MANUALLY MAINTAINED" comment block),
      replacing the `ReportingSystemReportsSeeder` provider entry (line ~69) and its import
      (line ~37). **Design ref:** D1, D2.

- [x] 5.2 **[TDD-exempt, generated file, region-fenced]** Edit `backend/src/@api/reporting/reporting.seeder.ts`
      — inject `ReportingSeedReportCategoriesService` and `ReportingSystemReportLoaderService`
      (constructor params, region-fenced). In `onApplicationBootstrap`: (a) build the `name → id` map
      from the new `reportCategories` static array (`@app/reporting/reporting.seed.ts`) directly — no
      find-by-name round-trip; (b) call `seedReportCategoriesService.seedAll(reportCategories, {
      ignoreDuplicates: true })` (INSERT-ONLY per 3.3's confirmed option shape — never
      `updateOnDuplicate` for categories); (c) `await this.systemReportLoader.load(categoryIdByName)`.
      Keep the existing `boundedContexts`/`permissions` seeding calls untouched. **Design ref:** D1, D2.

- [x] 5.3 **[mechanical deletion]** Delete
      `backend/src/@app/reporting/report/infrastructure/seeds/reporting-system-reports.seed.ts` and
      its `.spec.ts`. Confirm no remaining import references it (the only import site,
      `reporting.module.ts`, was updated in 5.1). **Design ref:** D1, proposal "What Changes" #3.

- [x] 5.4 **[verification]** Run the full touched-scope suite and confirm green:
      `pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/ src/@app/reporting/ src/@api/reporting/`.
      Then boot smoke per `catalyst-report-creator`'s Verification section:
      `pnpm --filter aurora-back start:dev` — confirm the app boots, the single cube's `systemReports`
      converges the existing `'Cuentas por rol'` row without deleting/recreating it, and no
      `ReportingSystemReportsSeeder` boot log remains.

## 6. Skill update (`catalyst-report-creator`) — depends on 1-5 being final (paths must match)

- [x] 6.1 **[TDD-exempt, skill/doc edit]** Edit `.claude/skills/catalyst-report-creator/SKILL.md`:
      - "The system in 60 seconds" (lines ~40-46): `systemReports` is REQUIRED (≥1); drop "or the
        minimal auto-generated instance"; the seed is now the consolidated `reporting.seeder.ts` (via
        `ReportingSystemReportLoaderService`), not `reporting-system-reports.seed.ts`.
      - Boot-validation note (lines ~47-51): add that a cube with zero `systemReports` now FAILS
        boot, like a missing `tenantColumns` entry.
      - L1 triage row (line ~74): remove "or the cube's minimal default".
      - Path B checklist (lines ~159-172): change "New category → add to `CATEGORY_PALETTE` in
        `reporting-system-reports.seed.ts`" to "add to the `reportCategories` array in
        `@app/reporting/reporting.seed.ts`"; make "Declare the requested instance in `systemReports`"
        mandatory, and instruct emitting the default
        `{ name, selection: { dimensions: [firstDim], measures: [firstMeasure] } }` for a brand-new
        cube (same useful default as before, now visible in the file at authoring time).
      - Gotchas table (lines ~191-201): add a row "`systemReports` missing/empty → App does not boot
        (by design)".
      - Resources (lines ~204-211): update — validator now throws on empty; seed file is
        `@app/reporting/reporting.seed.ts` (categories) + the loader service; remove the deleted
        `reporting-system-reports.seed.ts` line.
      **Design ref:** D7.

- [x] 6.2 **[TDD-exempt, skill/doc edit]** Edit
      `.claude/skills/catalyst-report-creator/references/cube-authoring.md` — mirror the three edits
      from 6.1: `CATEGORY_PALETTE`→`reportCategories` relocation, mandatory-declaration language for
      `systemReports`, and removal of any minimal-default mention. **Design ref:** D7.

- [x] 6.3 **[sync rule, mandatory after any skill edit]** Run the `catalyst-update-skill-registry`
      skill procedure to regenerate `.claude/skills/REGISTRY.md` after 6.1/6.2 (CLAUDE.md sync rule:
      "After creating, editing, deleting, or renaming any skill, invoke
      `catalyst-update-skill-registry`").

## 7. Final verification gate — fresh context, before archive

- [x] 7.1 Run `judgment-day` (blind dual review, fresh context) over the full diff — Complex tier per
      the proposal's Impact section. Reviewers must judge TEST QUALITY on 1.2/3.2/4.1 (would each RED
      test actually fail if the corresponding logic broke?), with special scrutiny on the 4.1
      favorites-before-report call-order assertion (D5's load-bearing invariant) and on 3.3's
      insert-only verification (never `updateOnDuplicate` for categories). Fix confirmed findings,
      then re-judge if findings were non-trivial.
      DONE: Round 1 found 2 confirmed real WARNINGs (category-UUID divergence on already-seeded DBs;
      tautological insert-only test) → fixed (DB-sourced category map; service owns insert-only) →
      Round 2 APPROVED (no CRITICAL/real WARNING; only doc-drift + a theoretical unguarded-read
      suggestion left as INFO). 186 tests green, build clean.
      **Security-review is NOT included** — per proposal/design, the security surface (auth/authz,
      secrets, public endpoints, uploads, raw SQL) is untouched; seeding uses domain services and a
      Sequelize bulk insert.

## 8. Post-archive (run AFTER `/opsx:archive`, not before)

- [ ] 8.1 Invoke `/business-rules:promote` to crystallize the new `BR-REPORT:
      system-report-required` rule (declared in the proposal's "Business rules affected" → `Nuevas`
      section) into `blueprint/reporting/business-rules/report.md` (state `proposed`, `[VERIFICAR]`
      markers). No Harness Rule promote task is scheduled — HR have no promote lifecycle (this
      change records COMPLY against the existing catalog, per `harness-rules-guard`).
