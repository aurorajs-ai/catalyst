## Why

Every chapter and every guided tour of the user manual repeats how a list and a form work: search,
filter, columns, export, create, edit and delete. The tour of `tools.key-value` is made only of generic steps, so it is
removed; its chapter spends four of six sections on common actions. With one manual per
module, the end user reads and sees the same explanation on every screen, and the screen-specific
content (fields, rules, processes) gets lost in the repetition. Task: T-347.

## What Changes

- The manual compile accepts guided tours and recorded videos in the general chapters
  (`docs/manual/<lang>/`), next to the bounded-context chapters it already merges.
- Two general tours: `general.list` and `general.form`. Their steps target an element by its role
  (`filter`, `table`, `main-action`, `header`, `save`, `help`), not by the `<bc>.<module>` prefix, so
  one tour fits every generated list or form screen.
- A screen has a list of tours instead of one tour: the general tour that matches the screen, plus
  the screen's own tour when its chapter declares one. A screen with no own steps has no own tour.
- On the first visit, the screen runs the unseen tours as one walk-through. A general tour is seen
  once per user, on the first list or form the user opens; after that, only the screen's own steps
  run.
- The help panel replaces the single "replay" action with one replay button per tour available
  on the screen.
- New general content in the scaffold (`docs/manual/es/`): one chapter for lists and forms, the two
  general tours, and one video for create, edit and delete, recorded on `/iam/account`.
- The `tools.key-value` tour is removed, and its chapter keeps only what is specific to that screen
  (fields, types, secret values, its rules). The generic sections move to the general chapter.
- The authoring rules (`catalyst-user-manual` skill, `/manual:write`) send generic list and form
  behavior to the general chapter; a screen chapter documents only its own fields, rules and
  processes.
- The CLI templates mirror the mechanism and the general content, so `catalyst new` and
  `catalyst upgrade` deliver them to installed projects.

Out of scope: several process tours per screen (no screen needs one today; the list of tours accepts
them later without a format change), and tours that cross screens (a tour covers one screen; the
assistant explains multi-screen processes).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guided-tours`: general tours that target elements by role; a screen offers a list of tours; the
  first visit merges unseen tours; the help action replays one tour chosen from a list of buttons.
- `in-app-user-manual`: general chapters may carry recorded videos, compiled and published like the
  videos of a bounded-context chapter.
- `user-manual-authoring`: generic list and form behavior is written once in the general chapter; a
  screen chapter and its tour document only what is specific to the screen.

## Business rules affected

None.

## Harness rules applicable

- HR-PORTS-001 COMPLY: the general tours live in the manual content and the runner in `@aurora`
  still receives a plain `Tour`; no bounded-context code or type enters `@aurora`.
- HR-BARRELS-002 COMPLY: the change adds no `@bridges` port or adapter.
- HR-BARRELS-005 COMPLY: new frontend imports go through the `@aurora/modules/manual` barrel.

## Impact

- `scripts/manual/compile.ts` and `scripts/manual/record.ts` (general tours and videos), plus their
  tests.
- `frontend/src/@aurora/modules/manual/` (tour model, runner, `ManualService`, help panel) and the
  `manual` i18n scope.
- `docs/manual/es/` (new) and `blueprint/tools/manual/es/` (Key Values chapter revised, its tour removed).
- `.claude/skills/catalyst-user-manual/SKILL.md` and `.claude/commands/manual/write.md`.
- `packages/cli/src/templates/` (monorepo scripts, frontend `@aurora/modules/manual`, scaffold
  `docs/manual`, `tools` manual, skill and commands).
- `backend/src/@aurora/modules/manual/` (and its template): the manual index it serves over GraphQL
  carries the tours, so the general tours reach the frontend through the same query.
