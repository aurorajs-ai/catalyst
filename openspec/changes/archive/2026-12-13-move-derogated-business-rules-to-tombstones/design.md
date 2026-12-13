# Design

## Context

See `proposal.md` — Why. The facts that shape the approach, measured in this worktree on 2026-12-13:

- `scripts/business-rules/generate-index.ts` parses `blueprint/*/business-rules/*.md` (glob in
  `parse-catalog.ts:41`, repeated in `validate-catalog.ts:24`) and calls the shared
  `buildIndex`/`buildHumanIndex` of `scripts/_catalog-runtime/build-index.ts`. The Harness Rules catalog
  (`scripts/harness-rules/*`) uses the same runtime, under a determinism contract
  (`build-index.determinism.test.ts`) and a byte-equal output contract (`build-index.ts:14-17`).
- `### Derogación` is free text inside the rule body. Over the 125 derogated rules: every note has a date;
  75 cite an archived change, 46 a Backlog task, 4 neither (`BR-HUB-APP-009..012`, derogated by the
  direct commit `b3655edbb`, found with `git log --follow -S`); no note cites both an archive and a task.
  76 notes name one other rule id, 7 name two, 42 none. Titles: median 161 characters, maximum 511; two
  contain `|`. No aggregate file is left without rules after the move, and the most frequent id prefix of
  every file is unchanged (so `promote`'s prefix inference is unaffected).
- Consumers of `byId` that must keep finding derogated ids with `state: "derogated"`:
  `scripts/processes/validate.ts:141-142`, `.claude/hooks/business-rules-injector.ts:183`,
  `.claude/hooks/inject-prompt-context.ts:306`, `check-core.ts`, `audit.ts`, `validate-citations.ts:85`
  and `promote.ts` (`nextSequentialId` reserves ids through `Object.keys(index.byId)`). The hooks skip
  `derogated` before reading any other field.
- The packager copies every `*.md` of `blueprint/<bc>/business-rules/` into
  `packages/cli/src/templates/backend/business-rules/<bc>/` (selection by directory,
  `scripts/packager/lib/business-rules-sidecar.mjs`), and `catalyst add`/`upgrade` installs those files
  and runs `br:generate`. The monorepo template ships `scripts/business-rules/**` and
  `scripts/_catalog-runtime/**` byte-identical; it ships no index and no rule file.
- Installed projects hold derogated rules in their own bounded contexts: tradichem
  `production-planning` has 19 (measured in `/Users/carlos/Projects/aurora/projects/`).

## Goals / Non-Goals

**Goals:**

- One place for a derogated rule: its tombstone row; one source for the index: the Markdown on disk.
- Every reader of `byId` keeps working without a change in its logic.
- Harness Rules output stays byte-identical.

**Non-Goals:**

- Tombstones for Harness Rules (no measured need; HR has its own lifecycle).
- Validating that each successor id exists, or deriving successors automatically: no incident asks for it.
- Reporting `@rule` citations to derogated ids as a new audit category.
- Refreshing `last_updated` of the aggregate files the migration slims down: it would reset the zombie
  clock of their active rules (`validate-citations.ts`) for a change that does not touch them.

## Decisions

### D1. The tombstone file: `blueprint/<bc>/business-rules/_tombstones.md`, one table per bounded context

The user chose Markdown beside the aggregate files (approach A). The leading underscore keeps the name out
of the aggregate namespace (aggregate files are kebab-case module names, `[a-z][a-z0-9-]*`), so it can
never collide with an aggregate and is excluded with one literal pattern. It is `*.md` in the same
folder, so three existing mechanisms pick it up with no change: the pre-commit block
(`^blueprint/[^/]+/business-rules/.*\.md$` regenerates and validates), the CI `paths:` filters, and the
packager sidecar (it ships to installed projects with its bounded context).

Shape — no frontmatter (the bounded context is the directory; no other file-level field has a consumer),
a short Spanish header, and one table:

```markdown
# Lápidas de hub

> Reglas derogadas de este bounded context. Su identificador no se reutiliza. El texto completo está en
> el historial de git y en el cambio que la derogó.

| ID             | Título                       | Derogada   | Cambio      | Sucesoras      |
| -------------- | ---------------------------- | ---------- | ----------- | -------------- |
| BR-HUB-APP-009 | <título de la regla>         | 2026-06-12 | `b3655edbb` | BR-HUB-APP-014 |
```

Column labels are Spanish and the index keys English, the deliberate mix of the catalog (convention 5 of
the skill). Each column has a consumer:

| Column | Consumer |
| --- | --- |
| `ID` | `byId` key; id reservation (`nextSequentialId`, D6); citation resolution |
| `Título` | `IndexedRule.title` (required), shown by `br:check`, `INDEX.md` and the processes/hook outputs that print a rule; tells a reader of an old `@rule` citation what the rule was without digging into git |
| `Derogada` | `tombstone.derogatedOn` and `last_updated` |
| `Cambio` | `tombstone.change` — where the full text and the reason live |
| `Sucesoras` | `tombstone.successors` — follows a chain to the rule in force |

`Cambio` accepts three forms because the data has three: `openspec/changes/archive/<name>/` (75),
`T-<n>` (46) and a commit `` `<sha>` `` (4). A Backlog id or a commit that belongs to the repository where
the derogation happened stays valid text in an installed project, exactly as the free-text note is today.
A `|` inside a title is written `\|` (GFM escaping) and the parser splits only on unescaped pipes.

Alternatives rejected: a `tombstones.md` without underscore (collides with a hypothetical aggregate
named `tombstones`); one file per aggregate (doubles the files for no consumer); YAML (the user chose
Markdown, and the catalog is Markdown end to end); keeping `Severidad` or `Origen` columns (no consumer
reads the severity of a rule that governs nothing; the origin is reachable through git).

### D2. Aggregate parsing excludes the tombstone file by one constant

The aggregate glob also matches `_tombstones.md`, which would fail the AJV frontmatter schema and yield a
file with zero rules. `scripts/business-rules/` declares the BR globs once — a positive pattern
`blueprint/*/business-rules/*.md` and the negative `!blueprint/*/business-rules/_tombstones.md` (fast-glob
applies negatives to the result) — and both `parse-catalog.ts` and `validate-catalog.ts` use that
constant instead of their two literals. `audit.ts` goes through `parseCatalog`, so it is covered too.
The tombstone file has its own parser in the BR scripts (D3). Rejected: a dedicated `parseCatalog` branch
in the shared runtime (HR would carry a BR-only concept).

### D3. The tombstone logic is BR-specific; the shared runtime only learns an optional field

A new module `scripts/business-rules/tombstones.ts` owns: parsing the tombstone files, turning a row into
an `IndexedRule`, merging the tombstones into a built index, the validation checks (D5), removing a rule
section from an aggregate file and appending a row (used by both `promote.ts` and the migration script).

The shared runtime changes in three backwards-compatible places, each inert for a catalog without
tombstones (HR):

- `types.ts`: `IndexedRule.tombstone?: RuleTombstone` (`{ derogatedOn, change, successors }`), the same
  optional-key pattern as `detect?`, so HR's serialized index does not change.
- `build-index.ts` `buildHumanIndex`: entries with `tombstone` go to a separate «Lápidas» table instead of
  the catalog table; the section is omitted when there are none, so HR's `INDEX.md` is byte-identical.
- `check-core.ts` `checkRule`: when the entry has `tombstone`, print date, change, successors and file
  instead of aggregates and paths (empty for a tombstone).

`buildIndex` itself is not touched: `generate-index.ts` calls it for the aggregate files and then merges
the tombstones with the BR function. Rejected: passing tombstones into `buildIndex` (widens the shared
signature for one catalog) and making `IndexedRule` fields optional (every consumer of `byId`, hooks
included, would need narrowing).

### D4. Index representation of a tombstone

Each tombstone is a `byId` entry with `state: "derogated"`, `filePath` = its `_tombstones.md`,
`bounded_contexts` = `[<bc of the directory>]`, `aggregates`/`paths`/`keywords` = `[]`, `severity` = `""`,
`last_updated` = derogation date, `tombstone` = `{ derogatedOn, change, successors }`. The values are
derived from the file, never invented: a tombstone governs nothing, so it has no paths, keywords or
severity. It is NOT added to `byBoundedContext`, `byAggregate`, `byKeyword` or `byPath`, whose job is to
route a reader to rules that govern something; today derogated rules do appear there and every consumer
filters them out afterwards.

Every consumer of `byId` keeps working unchanged because each one either only needs the key and `state`
(processes validator, citations, promote, audit) or skips `derogated` before reading other fields (both
hooks). The two places that print a whole entry (`checkRule`, `buildHumanIndex`) are adapted in D3.

Counters: `totalRules` = live rules + tombstones, `derogatedRules` = tombstones, `totalFiles` = aggregate
files only. The migration therefore keeps 370 / 125 / 43 and is checkable by equality.

Order in `byId`: live rules first (the existing `buildIndex` order), then tombstones by tombstone-file
path and row order — deterministic, so the CI drift check holds. A duplicate id between a live rule and a
tombstone, or between two tombstones, makes `br:generate` throw with the same `ID duplicado` message as a
duplicate between two aggregate files.

### D5. Validation: what `br:validate` rejects

Implemented as a BR `extraChecks` entry (the existing hook of `runCatalogValidation`), so the shared
validator is untouched. Errors (exit 1):

1. A rule section in an aggregate file whose id is a tombstone (AC #2).
2. A rule section in an aggregate file with `Estado` `derogated`; the message names
   `scripts/business-rules/migrate-tombstones.ts`. This makes the tombstone the only place for a derogated
   rule — the convention is enforced at its source, not tolerated in two shapes.
3. A malformed tombstone row (id, date, change form, successors) or a duplicate tombstone id.

The tombstone file is outside the aggregate globs (D2), so the frontmatter schema never sees it.

### D6. Promote derogates by writing the tombstone

`applyDerogation` becomes: locate the section in the aggregate file named by `byId[id].filePath`, remove
it (from its `## <id> —` heading to the next `## ` heading, dropping a trailing `---` separator left at the
end of the file), and append the row to `_tombstones.md` of the same directory (create the file with its
header when absent). Date = today, `Cambio` = `openspec/changes/archive/<archive>/`, `Sucesoras` = `—`.
The proposal does not know the successor's real id — promote assigns it in the same run — so the
`/business-rules:promote` continuation step (5.b, which already writes each new rule's body with the user)
fills `Sucesoras` with the confirmed id. The script does not guess it (Golden rule 1). An id that is
already a tombstone is reported as already derogated and nothing changes. `nextSequentialId` needs no
change: it already reads `Object.keys(index.byId)`, which now includes the tombstones.

### D7. Migration script: kept and shipped

`scripts/business-rules/migrate-tombstones.ts` moves every derogated aggregate-file rule to its tombstone,
reusing the D3 functions. From the `### Derogación` note it takes: date = the first ISO date of the note;
change = the archived change path, else `T-<n>`, else a commit written as `` commit `<sha>` ``; successors
= the rule ids the note names other than the rule itself. A rule with no date or no change stays in place,
is listed, and the script exits 1; the fix is one line in the note (name the change) and a re-run — no
override flags, no git archaeology inside the tool. It prints one review line per moved rule (id, date,
change, successors, first sentence of the note) so a person can correct successors where the note names
a related rule rather than a replacement (7 notes name two ids).

It is kept, not deleted after the one-shot run here: after `catalyst upgrade`, `br:validate` (D5.2) fails
in any project with derogated rules in its own bounded contexts until it migrates them (measured:
tradichem, 19). The packaged bounded contexts need no run in the projects — their slimmed files and
tombstone files arrive with the package sidecar. Exposed only as `npx tsx scripts/business-rules/
migrate-tombstones.ts` (named by the validation message and by `MIGRATION.md`), not as a `pnpm br:*`
alias: it is run once per project.

In this repository the four `BR-HUB-APP-009..012` notes get ``commit `b3655edbb` `` before the run.

### D8. Tests and runner

TDD with `node:test` through tsx. New tests live beside their subject in `scripts/business-rules/*.test.ts`
(tombstone parsing and merge, validation checks, promote derogation, citation classification, migration
extraction and rewrite), with fixtures under a temporary directory; the shared-runtime changes get tests
in `scripts/_catalog-runtime/*.test.ts` (human index with and without tombstones, `checkRule` output, and
the existing determinism test kept green). The root `test:catalog` glob gains
`"scripts/business-rules/**/*.test.ts"`; the emitted template's `package.json` derives from the root one,
and `scripts/packager/monorepo-mirror-artifacts.test.mjs` asserts the emitted subtree ships tests.
`validate-citations.ts` and `promote.ts` run `main()` on import, so the logic under test is extracted into
exported pure functions (`classifyCitations`, the derogation edit) and `main()` guarded to run only as the
entry point. Runner: `pnpm test:catalog`; related suites kept green: `pnpm test:hooks`,
`pnpm test:processes`, `pnpm test:packager`.

### D9. Architectural Artifact Gate record

The tombstone file is a new catalog convention (consented by the user). Gate items:

1. **Reason with evidence** — 43 % of the catalog (1.5 MB of 3.6 MB, 125 of 370 rules) is derogated text
   read by every person and agent that opens an aggregate file; chains up to seven derogations deep.
2. **Conflicts with existing mechanisms** — the generated index cannot hold the tombstone (approach B:
   it would become unrebuildable state and break the CI drift check); `### Derogación` in the aggregate
   file is the mechanism being replaced, not kept beside it (D5.2); git history keeps the full text but
   cannot reserve an id or resolve a citation; the archived change holds the reason but not the id
   reservation. No existing artifact covers "id reserved + successor pointer without the text".
3. **Impact** — the BR scripts and three shared-runtime spots (D3); every derogation now goes through
   the tombstone file; installed projects migrate once (D7); HR is untouched. Removing the convention
   later means moving rows back to sections from git history, which the same module can do.
4. **Where future readers find its rules** — format and column rules: `references/format.md` of
   `catalyst-business-rules-guard` (new «Lápidas» section, replacing the `### Derogación` template);
   procedure: `references/workflow.md` C.2 and Workflow A; pointer: the skill's inviolable conventions;
   orientation only: `docs/business-rules/README.md` file table (HR-DOCS-001: no format there).
5. **Consent** — given by the user before this change was created.

## Risks / Trade-offs

- [A project upgrades and its CI turns red on D5.2] → the error names the script; `MIGRATION.md` and the
  upgrade notes say to run it once; the run is mechanical and reviewed.
- [Successor extraction picks a related rule, not the replacement] → the review list after the run; 7
  measured notes name two ids and are checked by hand.
- [Removing a section leaves a dangling `---` or swallows a non-rule `## ` section] → the section ends at
  the next `## ` heading, the same boundary the parser uses; tests cover a rule at the end of a file and a
  rule followed by a pointer section.
- [The full text of a derogated rule is one `git log -S` away instead of in the file] → that is the
  intended trade; `Cambio` points to the change that holds the reason, and format.md gives the command.
- [Index consumers outside this repository read `severity`/`aggregates` of a derogated entry] → none
  found in this repository or the shipped template; every consumer filters `derogated` first.

## Migration Plan

1. Land the tooling with tests (tombstone module, generate, validate, citations, check, promote).
2. Add ``commit `b3655edbb` `` to the four `BR-HUB-APP-009..012` notes; run the migration script; review the
   list and correct successors; regenerate. Verify: counters 370/125/43 unchanged, the `byId` key set
   unchanged, `br:validate` exit 0, `br:validate:citations` orphan count unchanged, `pnpm test:hooks`
   baseline unchanged (the hooks never selected derogated rules).
3. Run `node scripts/packager/publish.mjs`; the template scripts, docs, skill, commands and the
   business-rules sidecars of the packaged bounded contexts follow.
4. Rollback: revert the merge; the index is regenerated from the restored Markdown.
