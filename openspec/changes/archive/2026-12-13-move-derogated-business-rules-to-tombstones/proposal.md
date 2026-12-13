# Proposal

Backlog task: **T-490** — Lápidas en el índice para las reglas de negocio derogadas (milestone m-38,
decision D2 of `doc-18`).

## Why

A derogated business rule stays whole in its aggregate file, so whoever reads the catalog (a person or
an agent) reads history that is no longer in force. Measured on 2026-12-12: 125 of 370 rules are
derogated and they hold 1.5 MB of the catalog's 3.6 MB (43 %), with long chains such as
BR-BPP-SUPPLIER-DOCUMENT 013 → 015 → 018 → 023 → 024 → 025 → 027 in
`blueprint/business-partner-portal/business-rules/supplier-document.md`. The full text is already kept
by git and by the change that derogated it; the aggregate file only needs what is in force.

## What Changes

- A derogated rule leaves its aggregate file and becomes a **tombstone**: one row in a per-bounded-context
  file `blueprint/<bc>/business-rules/_tombstones.md` with the rule id, its title, the derogation date, the
  derogating change (archived OpenSpec change, Backlog task or commit) and its successors (none, one or
  several).
- `pnpm br:generate` reads the tombstone files beside the aggregate files and emits each tombstone in
  `blueprint/business-rules-index.json` `byId` with `state: "derogated"` and a structured `tombstone`
  object, still as a pure function of the Markdown. `docs/business-rules/INDEX.md` lists tombstones in
  their own table.
- `pnpm br:validate` fails when a rule in an aggregate file takes a tombstone's id, when an aggregate file
  still holds a rule in state `derogated`, and when a tombstone row is malformed or duplicated.
  **BREAKING** for a project that keeps derogated rules in its own aggregate files: after the upgrade its
  `br:validate` fails until it runs the shipped migration script.
- `br:validate:citations` and `br:check <id>` resolve an id that is a tombstone (the citation is not an
  orphan; the check prints date, change and successors).
- `/business-rules:promote` derogates by removing the rule's section and appending its tombstone row,
  instead of flipping `Estado` in place.
- A migration script moves every derogated rule of a catalog to tombstones. It runs once over this
  repository's 125 rules and ships in the template, because installed projects hold derogated rules in
  their own bounded contexts (measured: tradichem `production-planning`, 19 rules).
- `format.md`, `workflow.md` and `SKILL.md` of `catalyst-business-rules-guard`, the
  `/business-rules:*` commands and `docs/business-rules/` describe the tombstone as the current
  convention.
- The CLI template carries the change (`scripts/business-rules/`, `scripts/_catalog-runtime/`, docs,
  skill, commands, and the business-rules sidecars of the packaged bounded contexts), so a project gets
  it with `catalyst upgrade`.

## Capabilities

### New Capabilities

- `business-rules-catalog`: how the business-rules catalog stores, indexes, validates, resolves and
  derogates rules — scoped in this change to derogation and tombstones, the first requirements this
  catalog gets as a spec.

### Modified Capabilities

- `scaffold-harness-runtime`: the emitted `test:catalog` script also runs the tests that now ship with
  `scripts/business-rules/`.

## Processes affected

None. No process is added, changed or retired. Processes that cite a derogated rule keep resolving it:
the index still carries every derogated id with `state: "derogated"`.

## Business rules affected

None. The 125 derogated rules change where they are stored, not their meaning or state; no active or
proposed rule is touched. The catalog tooling is not governed by any business rule (no `byPath` match for
`scripts/business-rules/**`, `scripts/_catalog-runtime/**` or the catalog files).

## Harness rules applicable

- HR-DOCS-001 COMPLY — `docs/business-rules/README.md` gains only an orientation line for the tombstone
  file; the tombstone format lives in `references/format.md` of `catalyst-business-rules-guard`.
- HR-ARTIFACTS-001 COMPLY — the template copies of the scripts and the business-rules sidecars are
  regenerated with `node scripts/packager/publish.mjs`; the existing drift gate
  (`cli-template-drift-check.yml`) already triggers on `blueprint/*/business-rules/*.md`, which matches
  `_tombstones.md`.

## Impact

- Code: `scripts/business-rules/` (generate-index, parse-catalog, validate-catalog,
  validate-citations, promote, a new tombstone module and the migration script, plus their tests);
  `scripts/_catalog-runtime/` (`types.ts` optional `tombstone` field, `build-index.ts` human index,
  `check-core.ts` rule view) with Harness Rules output unchanged; root `package.json` `test:catalog`.
- Data: every `blueprint/*/business-rules/*.md` holding derogated rules; new
  `blueprint/<bc>/business-rules/_tombstones.md` for seven bounded contexts; regenerated
  `blueprint/business-rules-index.json` and `docs/business-rules/INDEX.md`.
- Template: `packages/cli/src/templates/monorepo/{scripts,docs,.claude}/…` and
  `packages/cli/src/templates/backend/business-rules/<bc>/`.
- Docs: `catalyst-business-rules-guard` skill and references, `.claude/commands/business-rules/*`,
  `docs/business-rules/{README,ARCHITECTURE,MIGRATION}.md`, `.claude/skills/REGISTRY.md`.
- Installed projects: after `catalyst upgrade`, a project with derogated rules in its own bounded
  contexts runs the migration script once.
