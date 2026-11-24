## ADDED Requirements

### Requirement: The distributed template carries no business-rules index

The emitted monorepo template MUST NOT contain `blueprint/business-rules-index.json` nor
`docs/business-rules/INDEX.md`. Both are derived from the `blueprint/*/business-rules/*.md` files on
disk, and the template ships none of those files, so an index copied from this repository would
describe bounded contexts the project does not have. Keeping them out of the template also keeps them
out of `aurora/scaffold`, so `catalyst upgrade` never merges them. The rest of the business-rules
tooling keeps shipping: `scripts/business-rules/`, the `br:*` scripts, the `run_catalog
'business-rules'` pre-commit block, and `docs/business-rules/_schema.json`, `README.md`,
`ARCHITECTURE.md` and `MIGRATION.md`.

#### Scenario: Neither index file is emitted

- **WHEN** the packager finishes and `packages/cli/src/templates/monorepo/` is inspected
- **THEN** neither `blueprint/business-rules-index.json` nor `docs/business-rules/INDEX.md` exists

#### Scenario: The rest of the business-rules documentation still ships

- **WHEN** `packages/cli/src/templates/monorepo/docs/business-rules/` is inspected
- **THEN** it contains `_schema.json`, `README.md`, `ARCHITECTURE.md` and `MIGRATION.md`

### Requirement: `catalyst new` SHALL generate the project's business-rules index after the install

`catalyst new <app>` MUST run `pnpm br:generate` at the project root after `pnpm install` has
finished, because the script runs through `tsx`, which the install provides. The generated
`blueprint/business-rules-index.json` and `docs/business-rules/INDEX.md` are install-time artifacts: they
exist in the working tree of `main` and are not part of the `aurora/scaffold` commit. A project with no
rule files gets an empty but valid index, so the catalog scripts that require an index find one from
the first moment.

#### Scenario: A new project has its own empty index

- **WHEN** `catalyst new <app>` finishes
- **THEN** `<app>/blueprint/business-rules-index.json` exists and reports `totalRules` `0`
- **AND** `<app>/docs/business-rules/INDEX.md` exists

#### Scenario: The index stays out of the scaffold commit

- **WHEN** the files of the `aurora/scaffold` commit of a new project are listed
- **THEN** neither `blueprint/business-rules-index.json` nor `docs/business-rules/INDEX.md` is among them

#### Scenario: The catalog scripts find an index in a new project

- **WHEN** `pnpm br:check` runs in a project just created by `catalyst new`
- **THEN** it does not fail with the missing-index message

## MODIFIED Requirements

### Requirement: The emitted harness index carries a normalized generation timestamp

The `generatedAt` field of the emitted `blueprint/harness-rules-index.json` MUST be rewritten to the
fixed sentinel at copy time, as the `- Generado:` line of the emitted `docs/harness-rules/INDEX.md` is.
The source value is wall-clock (stamped by `pnpm hr:generate`) and the drift check compares whole
directories rather than lines, so an unrelated `hr:generate` run would otherwise report drift on an
untouched mirror.

#### Scenario: Sentinel value in the emitted index

- **WHEN** the `generatedAt` field of the emitted harness index is read
- **THEN** its value is `1970-01-01T00:00:00.000Z`, the same sentinel the emitted harness `INDEX.md`
  carries

#### Scenario: Two consecutive packager runs are byte-identical

- **WHEN** the packager runs twice in a row over the same source tree with no semantic change
- **THEN** the emitted harness index is byte-identical across both runs
