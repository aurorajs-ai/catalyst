# Design

## Context

See proposal.md - Why. Three pieces read a process step today:

- `scripts/processes/validate.ts` checks the shape of a step (`STEP_KEYS = ['screen', 'optional']`) and
  resolves `screen: <bc>.<module>` against the navigation tree (`readNavigationTree` of
  `scripts/manual/compile.ts`), only for an `active` process.
- `scripts/processes/catalog.ts` (`parseProcesses`) gives the steps to the manual compile, which only uses
  the process ids and statuses, and to the manual dossier, which prints the steps for `/manual:write`.
- `blueprint/<bc>/actions.yaml` is read and fully validated by `manual:compile` (`readActions`): unique ids,
  a route that the navigation tree has, `kind` in `open | create`, a label for every manual language.

The CI catalog check runs `processes:validate` and `manual:compile` together. `scripts/processes/**`,
`scripts/manual/**`, `.claude/**` and `docs/**` reach the CLI template through
`scripts/packager/monorepo.mjs`, which copies them byte-equal.

## Goals / Non-Goals

**Goals:**

- A step is a reference to one guided action; the kind of the step (open or create) is the kind of that
  action.
- A project that upgrades sees, at the first `processes:validate`, what to change and how.

**Non-Goals:**

- No change to the shape of `actions.yaml`, to `readActions` or to what the assistant does with an action.
- No reference from an action back to a process.
- No automatic migration of a project's `processes.yaml`: the CLI does not rewrite blueprint files.

## Decisions

### D1 — A step is `{ action, optional? }` and carries no kind

The action already declares `kind`, its route and its labels. Repeating any of them in the step creates two
sources for one fact. Alternative considered: `{ screen, operation }`, which keeps the screen and adds the
missing verb; rejected because the process would still not be a sequence of actions and the two catalogs
would keep two identifiers for one screen.

### D2 — The validator reads only the action ids; `manual:compile` stays the owner of the action shape

`validate.ts` reads `blueprint/<bc>/actions.yaml` of each bounded context with a process file and collects
the `id` of every entry that is a mapping with a string `id`. It does not reuse `readActions`: that function
needs the tours and the manual languages, and it throws on the first shape error, which belongs to the
manual compile. A file that is not a YAML list yields no ids, so every step of an `active` process of that
bounded context fails with "not declared", which points at the file; `manual:compile` reports the real cause
when it runs (locally, or in CI once `processes:validate` passes).

The manual dossier resolves each step's `route` from the same `actions.yaml`, so `/manual:write` knows the
screen of every step (`null` for an action the bounded context does not declare).

The reference context changes from `navigationUrls` to `actionIdsByBc: ReadonlyMap<string, ReadonlySet<string>>`.
`validate.ts` no longer imports `readNavigationTree`. The navigation check is not lost: an action whose
route is not in the navigation tree already fails `manual:compile`.

### D3 — The status exception stays (decided with the owner on 2026-12-13)

An `active` process needs every action to exist. A `planned` or `retired` process needs only kebab-case
ids. An action requires a route of the navigation tree, so a process cannot reference an existing action
before its screen exists; without the exception a `planned` process could not be declared ahead of its
screen.

### D4 — The removed key `screen` has its own error

`screen` is not reported as an ordinary unknown key. The error says: `"screen" was replaced by
"action: <id>", the id of a guided action of blueprint/<bc>/actions.yaml`. This is the error an installed
project meets after the upgrade, so the fix is named where the failure appears (golden rule 2), and the
CHANGELOG entry repeats it for the person who reads before upgrading.

### D5 — Migration of the catalog of catalyst

Each step takes the action of its bounded context whose route is `/<bc>/<module>` of the old screen. When a
route has more than one action, the step takes the one the goal of the process describes (to create a
record, the `create` action). The nine steps with no action get a new `open` action, with the existing
naming (`open-<plural>`, `label: { es: Abrir los/las ..., en: Open the ... }`) and no `tourId`. All four
bounded contexts have a manual in `es` and `en` only, so two labels each.

### D6 — Test strategy

TDD on hand-written logic: `scripts/processes/validate.test.ts` and the reader tests first, red then green.
Runner: `pnpm test:processes`. The fixtures of `scripts/manual/dossier.test.ts` and
`scripts/manual/compile.test.ts` that write `screen:` steps move to `action:`; runner: `pnpm test:manual`.
The catalog of catalyst is checked by running `pnpm processes:validate` and `pnpm manual:compile`. The
template mirror is checked with `pnpm test:packager`.

## Risks / Trade-offs

- [An installed project fails `processes:validate` after the upgrade] → the error of D4 names the
  migration, and the CHANGELOG BREAKING entry gives the steps before the upgrade.
- [A project with processes but no `actions.yaml` in a bounded context] → every `active` step fails with
  "not declared"; the fix is to declare the action, which is the point of the change.
- [`processes:validate` alone no longer catches a dead route] → `manual:compile` catches it in the same
  CI check, as a later step: it runs once `processes:validate` passes.

## Migration Plan

1. Land the validator and the reader with their tests.
2. Add the nine `open` actions and migrate the nine `processes.yaml` in the same commit as the
   validator, so `main` never holds a catalog that its validator rejects.
3. Update the skill, the commands and `docs/processes/README.md`.
4. Run the packager and add the CHANGELOG entry.

Rollback: revert the pull request; no data or schema changes.
