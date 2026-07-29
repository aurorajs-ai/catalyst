# Tasks: drop-preservation-region-engine

TDD is ACTIVE for the logic changes (engine deletion in `file-writer.ts`/`lock-file.ts`, and the scalar-array options emission). Follow red → green → refactor: adjust the FAILING test first, see it fail, then change the code. Test runner: `pnpm exec mocha` scoped to the touched suite (e.g. `--forbid-only "test/generator/engine/file-writer.test.ts"`). Mechanical marker removals and doc edits are exempt (no logic to assert).

## 1. Tests first (red) — logic changes only

- [x] 1.1 Adjust `test/generator/engine/file-writer.test.ts`: remove the "preservation regions integration" describe block; assert the new uniform behavior — a region-less generated file is overwritten in place when `sha1(currentFile)` matches its lock `integrity`, and produces an `.origin` of the new template content when it diverges. See it red against the current region-aware code.
- [x] 1.2 Red test (codegen, pattern `test/codegen/frontend/*`): render `__module_name__-form.component.ts.eta` with a fixture aggregate carrying a scalar-`array` property + relational widget (`multiple-search-select`, NO `relationship`) and assert: (a) the form declares `readonly <propCamel> = input<Option[]>([])`; (b) the `Option` type is imported from `@aurora`; (c) the `init` projection emits the null-filtered form `(init.<propCamel> ?? []).flatMap((v) => (v != null ? [v] : []))`. Same assertions for `-form-embed.component.ts.eta`.

## 2. Concern 2 — scalar-array-with-relational-widget fix (green)

- [x] 2.1 In `__module_name__-form.component.ts.eta`: add a pass that collects scalar-array fields carrying a relational widget (`widget?.type` in the relational set AND no `relationship`); for each emit `readonly <propCamel> = input<Option[]>([])`; import `Option` from `@aurora` when ≥1 such field exists; null-filter their `init` projection (`(init.<propCamel> ?? []).flatMap((v) => (v != null ? [v] : []))`). Tests 1.2 green.
- [x] 2.2 Mirror the same fix in `__module_name__-form-embed.component.ts.eta`.

## 3. Concern 1 — remove markers from codegen templates

- [x] 3.1 Remove the `<!-- #region AURORA:FORM-FIELDS-START -->` / `<!-- #endregion AURORA:FORM-FIELDS-END -->` lines (and the explanatory comment referencing the region in the setup block) from `__module_name__-form.component.ts.eta`; the `form-body` include emits directly inside `<ng-container *transloco>`.
- [x] 3.2 Same removal in `__module_name__-form-embed.component.ts.eta`.

## 4. Concern 1 — remove engine logic

- [x] 4.1 Delete from `src/generator/engine/lock-file.ts`: `extractPreservationRegions`, `stripPreservationRegions`, `sha1WithPreservation`, `normalizeRegionBody`, `hashRegionBodies`, `mergePreservationRegions`, `MergeResult`, and the internal parser helpers (`parseRegions`, `scanTokens`, `buildHtmlTokenRegex`, `lineOfIndex`, `NAME_PATTERN`, `TokenMatch`, `RegionSpan`). Keep `sha1`, lock load/save, `findLockFile`. Update `isFileUnmodified` to compare against `sha1(content)` (full content) instead of `sha1WithPreservation`. Remove the preservation-region line from the file's top comment.
- [x] 4.2 Update `src/generator/engine/file-writer.ts`: drop the region imports; in `writeFile` set `integrity = sha1:${sha1(contents)}` and stop populating `regions`; in `handleExistingFile` replace the region-aware merge + `skeletonUnchanged` with a plain `sha1(currentFile) === lockEntry.integrity` check — overwrite with `contents` when unchanged, write `.origin` of `contents` when diverged; delete `logRegionOutcomes` and the `MergeResult` usage. Keep the `FILE_TAGS` ignored-file short-circuit and the `.origin` path logic.

## 5. Concern 1 — model + lock version

- [x] 5.1 In `src/generator/domain/model.ts`: remove `regions?: Record<string, string>` from `LockFile` and its JSDoc; update the `DetailMode` JSDoc to drop the `AURORA:FORM-FIELDS-START/END` sentence (replace with: custom form bodies are reconciled via `.origin`).
- [x] 5.2 Bump `LOCK_JSON_VERSION` in `src/generator/domain/config.ts` to mark the format change (new locks no longer carry `regions`).

## 6. Concern 1 — remove markers from scaffold form files (mechanical)

- [x] 6.1 Remove the two marker lines from each of the 14 scaffold form files (13 `*-form.component.ts` + `permission-form-embed.component.ts`) under `src/templates/frontend/packages/{iam,o-auth,hub}/.../features/`: iam (user, tenant, role, bounded-context, permission, permission-embed, tag), o-auth (client, application, authorization-code, access-token, scope, refresh-token), hub (app). Leave the field markup in place; only the `#region`/`#endregion` comment lines go.

## 7. Concern 1 — remove region tests

- [x] 7.1 Delete `test/generator/engine/lock-file.test.ts` (entirely region-engine coverage). Confirm `test/codegen/frontend/relational-widget-without-relationship.test.ts` is KEPT (it guards concern 2, not regions).

## 8. Docs

- [x] 8.1 Remove the `## Preservation Regions` section from `aurora-catalyst-cli/CLAUDE.md` (the full section, ~39 lines).
- [x] 8.2 In CLAUDE.md `## Frontend module emission`: remove the sentence stating custom form bodies are supported via the `AURORA:FORM-FIELDS-START/END` preservation region; replace with a note that custom form bodies are reconciled via `.origin` on regen.

## 9. Build, test, review

- [x] 9.1 `pnpm build` (refreshes `dist/`, copies templates) — must compile with the region functions and `LockFile.regions` gone (no dangling imports).
- [x] 9.2 Scoped Mocha green: `test/generator/engine/file-writer.test.ts` and the codegen form suites; then `pnpm test` (full, includes lint via posttest) — zero regressions.
- [x] 9.3 `/code-review` (Medium tier) in fresh context over the diff. Judge that the file-writer test would FAIL if `.origin`-on-divergence regressed, and that the scalar-array test would FAIL if the options input were dropped. Fix confirmed findings.

## 10. Close

- [x] 10.1 Write `archive-memo.md` (repo convention): first `catalyst generate` after this change produces an `.origin` for every existing form (markers on disk vs region-free template) — 12 standard forms `catalyst origin accept`, the 2 custom forms (hub/app, o-auth/application) re-apply their custom body from `catalyst origin diff` then accept. NOTE the supersede of `migrate-codegen-to-signal-forms` (its "PRESERVED — FORM-FIELDS regions" lines no longer hold). WARN: never expect silent in-place overwrite — divergence is always an `.origin`.
