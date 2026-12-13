# Tasks

Runner for every test task: `pnpm test:catalog` (scope it to the file under test with
`node --import tsx --test <file>` while iterating). TDD: each `(red)` task writes the failing test and
watches it fail before its `(green)` task writes the code.

## 1. Test runner

- [x] 1.1 Extend the root `package.json` `test:catalog` script with `"scripts/business-rules/**/*.test.ts"`; verify `pnpm test:catalog` still passes (no BR test exists yet, the glob matches nothing and the run stays green)

## 2. Tombstone module: parse and index (design D1, D3, D4)

- [x] 2.1 (red) Write `scripts/business-rules/tombstones.test.ts`: parsing a `_tombstones.md` fixture returns one row per table line with id, title (an escaped `\|` unescaped), date, change (the three forms; backticks stripped from the commit), successors (comma list, `—` → empty); a row with five cells but an escaped pipe in the title parses; a file with no table returns no rows; see the tests fail
- [x] 2.2 (green) Implement the parser and the BR glob constant (`blueprint/*/business-rules/*.md` plus `!blueprint/*/business-rules/_tombstones.md`, and the tombstone glob) in `scripts/business-rules/tombstones.ts`; verify 2.1 passes
- [x] 2.3 (red) Add tests for the merge: a tombstone becomes a `byId` entry with the D4 shape (`state` `derogated`, `filePath`, `bounded_contexts` from the directory, empty `aggregates`/`paths`/`keywords`, `severity` `""`, `last_updated` = date, `tombstone` object); it is absent from `byBoundedContext`, `byAggregate`, `byKeyword`, `byPath`; `totalRules` and `derogatedRules` include it and `totalFiles` does not; a tombstone id equal to a live id or to another tombstone throws `ID duplicado`; the merge output is identical for tombstone files given in any order; see them fail
- [x] 2.4 (green) Implement the merge and the optional `IndexedRule.tombstone?: RuleTombstone` in `scripts/_catalog-runtime/types.ts` (exported from `index.ts`); verify 2.3 passes and `scripts/_catalog-runtime/build-index.determinism.test.ts` stays green

## 3. Generator and human index

- [x] 3.1 (red) Add a test in `scripts/_catalog-runtime/` for `buildHumanIndex`: with tombstones, live rules stay in the catalog table and tombstones go to a separate «Lápidas» table (id, title, date, change, successors, link); without tombstones the output is byte-identical to the current one (HR case); see it fail
- [x] 3.2 (green) Adapt `buildHumanIndex` in `scripts/_catalog-runtime/build-index.ts`; verify 3.1 passes
- [x] 3.3 Wire `scripts/business-rules/parse-catalog.ts` to the glob constant (excluding `_tombstones.md`) and `scripts/business-rules/generate-index.ts` to parse the tombstone files and merge them after `buildIndex`; verify `pnpm br:generate` on the current catalog (no tombstone file yet) leaves `blueprint/business-rules-index.json` and `docs/business-rules/INDEX.md` unchanged except `generatedAt`, that it succeeds in a temporary repo root with no `blueprint/*/business-rules/` (index `totalRules` 0), and that `pnpm hr:generate` leaves both HR files unchanged except the timestamp

## 4. Validation (design D5)

- [x] 4.1 (red) Add tests for the BR extra checks: a rule section whose id is a tombstone → error naming both files; a rule section with `Estado` `derogated` in an aggregate file → error naming `scripts/business-rules/migrate-tombstones.ts`; a malformed row (bad id, non-ISO date, change outside the three forms, successor that is not a rule id or `—`) → error; a duplicate tombstone id → error; a well-formed tombstone file without frontmatter → no issue; see them fail
- [x] 4.2 (green) Implement the checks and pass them as `extraChecks` from `scripts/business-rules/validate-catalog.ts`, which also uses the glob constant; verify 4.1 passes

## 5. Citations and br:check

- [x] 5.1 (red) Add a test for the citation classification: a citation to a tombstone id is resolved, a citation to an unknown id is an orphan; see it fail (the logic is not exported yet)
- [x] 5.2 (green) Extract the classification of `scripts/business-rules/validate-citations.ts` into an exported pure function, run `main()` only as the entry point; verify 5.1 passes and `pnpm br:validate:citations` prints the same counts as before
- [x] 5.3 (red) Add a test in `scripts/_catalog-runtime/` for the rule view of `check-core.ts`: an entry with `tombstone` prints state, date, change, successors and file; an entry without it prints exactly what it prints today; see it fail
- [x] 5.4 (green) Implement it (export the formatter `checkRule` uses); verify 5.3 passes

## 6. Promote (design D6)

- [x] 6.1 (red) Add `scripts/business-rules/promote.test.ts` over fixture files: `deroga` removes the section (including a rule at the end of the file, no dangling `---`, and a rule followed by a non-rule `## ` pointer section that must survive) and appends the row to `_tombstones.md`, creating the file with its header when absent, with today's date, the archive path and `—`; an id that is already a tombstone changes nothing and is reported; the next id of a prefix whose highest id is a tombstone skips it; see them fail
- [x] 6.2 (green) Implement the remove/append functions in `scripts/business-rules/tombstones.ts`, use them from `scripts/business-rules/promote.ts`, and run `main()` only as the entry point; verify 6.1 passes and `npx tsx scripts/business-rules/promote.ts <archive> --dry-run` still reports as before
- [x] 6.3 Update `.claude/commands/business-rules/promote.md`: the `deroga` step writes the tombstone, and the continuation (5.b) fills `Sucesoras` with the confirmed successor id; verify by reading it against D6

## 7. Migration script (design D7)

- [x] 7.1 (red) Add `scripts/business-rules/migrate-tombstones.test.ts` with notes copied from the real catalog: date = first ISO date; change = archive path, else `T-<n>`, else `` commit `<sha>` ``; successors = other rule ids in the note; a note with no change leaves the rule in place, lists it and the run exits non-zero; a catalog without derogated sections changes nothing and exits 0; see them fail
- [x] 7.2 (green) Implement `scripts/business-rules/migrate-tombstones.ts` on top of the tombstone module, printing one review line per moved rule; verify 7.1 passes

## 8. Migrate this repository's catalog (AC #1)

- [x] 8.1 Record the baseline: `totalRules`/`activeRules`/`derogatedRules`/`proposedRules`/`totalFiles` (370/245/125/0/43 expected), the sorted `byId` key set, the orphan count of `pnpm br:validate:citations`, and the byte size of `blueprint/*/business-rules/*.md`
- [x] 8.2 Add ``commit `b3655edbb` `` to the `### Derogación` notes of `BR-HUB-APP-009`, `-010`, `-011` and `-012` in `blueprint/hub/business-rules/app.md`; run `npx tsx scripts/business-rules/migrate-tombstones.ts`; verify it exits 0 and moves 125 rules
- [x] 8.3 Review the printed list against each note; correct `Sucesoras` in the seven rows whose note names two ids and in any row where the named id is a related rule, not a replacement; record the corrections in the task notes
  - Corrected `Sucesoras` to the single replacement named by «Reemplazada por» (the second id is a related rule): `BR-AUTOMATION-STATE-MACHINE-005` → `-010`, `BR-BPP-PURCHASE-INVOICE-HEADER-006` → `-039`, `BR-BPP-PURCHASE-INVOICE-HEADER-071` → `-081`, `BR-BPP-SUPPLIER-DOCUMENT-039` → `-041`. Kept both ids where the note names both as replacements: `BR-BPP-LEGAL-ENTITY-003`, `BR-BPP-PURCHASE-INVOICE-HEADER-034`.
- [x] 8.4 Run `pnpm br:generate && pnpm br:validate`; verify exit 0, the counters and the `byId` key set equal the 8.1 baseline, no aggregate file contains `| Estado | \`derogated\``, the citation orphan count is unchanged, and the catalog size dropped by about 1.5 MB
- [x] 8.5 Verify consumers: `pnpm test:hooks` (the `br-hr-regression-baseline.txt` fixture must stay byte-identical — the hooks never selected derogated rules; a diff is investigated, not regenerated blindly), `pnpm test:processes` and `pnpm processes:validate` pass

## 9. Documentation and skill (AC #5)

- [ ] 9.1 `.claude/skills/catalyst-business-rules-guard/references/format.md`: replace the `### Derogación` template with a «Lápidas» section (file, columns, three `Cambio` forms, `\|` escaping, how to recover the full text with `git log -S "## <ID> —"`); drop `derogated` from the per-rule `Estado` values of an aggregate file
- [ ] 9.2 `references/workflow.md`: Workflow A step 5.a (`deroga` writes the tombstone; 5.b fills successors) and C.2 (manual derogation = remove the section + add the row); `references/audit.md` if its counters text changes
- [ ] 9.3 `.claude/skills/catalyst-business-rules-guard/SKILL.md`: the tombstone as an inviolable convention (derogated rules live only in `_tombstones.md`; ids never reused)
- [ ] 9.4 `.claude/commands/business-rules/{document,audit}.md` where they describe derogated rules; `docs/business-rules/README.md` (orientation line in the file table only — HR-DOCS-001), `ARCHITECTURE.md` (generator, validator, promote flow, index shape) and `MIGRATION.md` (run `migrate-tombstones.ts` once after upgrading); verify `pnpm br:validate` and a grep for `### Derogación` in skill/commands/docs leave only historical mentions
- [ ] 9.5 Run the `catalyst-update-skill-registry` skill (`.claude/skills/catalyst-update-skill-registry/SKILL.md`) after the SKILL.md edit; verify `.claude/skills/REGISTRY.md` is consistent

## 10. CLI template (AC #6)

- [ ] 10.1 (red) Extend `scripts/packager/monorepo-mirror-artifacts.test.mjs`: the emitted `scripts/business-rules/` ships at least one `*.test.*` file and the emitted `package.json` `test:catalog` covers `scripts/business-rules/**/*.test.ts`; see it fail before publishing
- [ ] 10.2 (green) Run `node scripts/packager/publish.mjs`; verify `packages/cli/src/templates/monorepo/scripts/{_catalog-runtime,business-rules}`, `.claude/` and `docs/business-rules/` match their sources, `packages/cli/src/templates/backend/business-rules/<bc>/` carries `_tombstones.md` and the slimmed files for every packaged bounded context with derogated rules, a second publish leaves `git status --porcelain -- packages/cli/src/templates` empty, and `pnpm test:packager` passes

## 11. Catalog reviews (AC #7, AC #8)

- [ ] 11.1 Run `/processes:check` and `/business-rules:check` over the branch diff; record in T-490 AC #7 the outcome `sin cambios | actualizados <ids>`
- [ ] 11.2 Review the technical documentation with the `catalyst-docs-from-spec` skill over T-490 and the diff; record in T-490 AC #8 the outcome `sin cambios | actualizada <PR de docs>`

## 12. Verification

- [ ] 12.1 Full suites: `pnpm test:catalog`, `pnpm test:hooks`, `pnpm test:processes`, `pnpm test:packager`, `pnpm br:generate && pnpm br:validate`, `pnpm hr:generate && pnpm hr:validate` (HR files unchanged except the timestamp); Prettier and the barrels lint on the diff
- [ ] 12.2 SPEC CONFORMITY — in FRESH context, a read-only verifier (Read/Grep/Glob plus Bash for scoped tests, no edits) walks every requirement and scenario of `specs/business-rules-catalog/spec.md` and `specs/scaffold-harness-runtime/spec.md` and classifies each as implemented, partial or missing with evidence (file:line and the covering test); checked boxes are not evidence; partial or missing items go back to implementation before 12.3
- [ ] 12.3 FINAL verification — in FRESH context, not by the implementer: `judgment-day` with two blind judges, orchestrator-verified findings, fixes, one scoped re-judge; plus `/code-review high` because the diff touches `packages/`; each new test is judged on whether it would fail if the logic it covers broke

## Workflow follow-up

- After archive: per `operations.archive.guidance`, this proposal declares no rule action, so `/business-rules:promote` records `sin cambios` in T-490.
- After archive: document the archived change with `catalyst-docs-from-spec` (the change touches `scripts/`, `.claude/` and `packages/cli/`) and record the docs PR number or `sin cambios` in T-490.
