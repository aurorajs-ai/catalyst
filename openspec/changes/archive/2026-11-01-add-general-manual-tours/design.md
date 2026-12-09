## Context

See proposal.md - Why. The current mechanism, measured in the code:

- `scripts/manual/compile.ts` merges two sources into one manual per language: general chapters
  (`docs/manual/<lang>/*.md`, id `general.<baseName>`, no route) and bounded-context chapters
  (`blueprint/<bc>/manual/<lang>/*.md`, id `<bc>.<module>`, a route from the navigation tree). Only a
  bounded-context chapter may carry a tour (`tours/<chapter>.yaml`) or a video marker; a general
  chapter is skipped for both.
- `ManualIndexEntry.tour` holds at most one tour per chapter; its id is the chapter id. The backend
  (`backend/src/@aurora/modules/manual/`) serves that index over GraphQL (`ManualTour`,
  `ManualTourStep`).
- `ManualHelpPanel` resolves ONE tour for the current URL (`ManualService.tourForRoute`), registers it
  in `TourRunnerService`, and starts it on the first visit. The ids of the seen tours live in the
  account (`meta.tours`). A form route (`/tools/key-value/new`) has no chapter, so it has no tour.
- The generated templates mark six roles as `data-tour="<bc>.<module>.<role>"`: `header`, `help`,
  `main-action`, `filter` and `table` on lists; `header`, `help` and `save` on forms (page and dialog
  frames).
- The packager already mirrors `docs/**` into the monorepo template, and `blueprint/<bc>/manual/` into
  the manual sidecar of each package (`scripts/packager/lib/manual-sidecar.mjs`).

## Goals / Non-Goals

**Goals:**

- One general tour per screen kind (list, form), written once, that runs on every generated screen
  of that kind.
- A screen exposes every tour that applies to it, so the help panel can replay each one.
- Recorded videos in general chapters, with the same steps-file format and recorder.

**Non-Goals:**

- Several own tours per chapter (see proposal.md - Out of scope).
- A general tour for a form opened in a dialog on top of a list (see Risks).
- A new mark in the templates: the six existing roles are enough.

## Decisions

### D1. Two general chapters, one tour each

The general content is split into `docs/manual/es/02-listados.md` and `docs/manual/es/03-formularios.md`
(the numeric prefix keeps the existing file-name order), and each one carries its tour:
`docs/manual/es/tours/02-listados.yaml` and `tours/03-formularios.yaml`.

Why: the compile rule "a tour file is named after its chapter" stays as it is, and each tour links to
its own chapter in the help panel. Alternative rejected: one chapter "listados y formularios" with
two tours, which needs several tours per chapter, the format this change keeps out of scope.

### D2. A general tour declares its screen kind and targets roles

A general tour file has one more top-level key, `screen: list | form`, and each step's `target` is a
bare role (`filter`, `table`, `main-action`, `header`, `help`, `save`). The compile:

- requires `screen` in a general tour and rejects it in a bounded-context tour;
- requires a role from the six-role list in a general tour, and keeps the full `data-tour` value in a
  bounded-context tour;
- gives a general tour the id `general.<screen>` (`general.list`, `general.form`).

Why the id comes from `screen` and not from the file name: the base name of a general chapter is
language-specific (`02-listados` in `es/`, `02-lists` in `en/`). The account stores the seen ids, so a
file-based id would show the tour again to a user who switches language.

Why the screen kind is declared and not derived from the targets: `header` and `help` exist on both
kinds, so the steps alone cannot tell which screen the tour is for.

The runner resolves a role to the selector `[data-tour$=".<role>"]`. A general tour applies to the
screen on display by its kind: a `form` screen is one that shows `save`; a `list` screen is one that
shows `table` and no `save`. `save` is exclusive to the form template, but `table` is not: a generated
list in `mode="embed"` keeps its `table` mark inside a parent detail page, which also has `save`, and
that page is a form. The rule is a contract with the generated templates, not a guess.
HR-PORTS-001: the runner stays free of any bounded-context name; roles and kinds are framework vocabulary.

### D3. The index carries the tour title and kind; the frontend resolves a list of tours

`ManualTour` (compile output, backend GraphQL type and its records) gains:

- `title`: the H1 of the tour's chapter, shown on the replay button;
- `screen`: `list`, `form`, or `null` for a bounded-context tour.

`ManualService.tourForRoute(route)` becomes `toursForRoute(route)`, which returns the own tour of the
chapter whose route is the screen (if any) plus every general tour. `TourRunnerService.register`
receives that list. Alternative rejected: resolving the general tour in the backend, which does not
know which screen the user is on.

### D4. First visit: one walk-through of the unseen tours; replay: one chosen tour

`startWhenRendered(tours)` waits until the screen has a target, as today, then:

1. keeps the general tours whose anchor role is present, and the own tour;
2. drops the tours already in `meta.tours`;
3. runs the rest as ONE driver run, general steps first, then own steps;
4. on finish or close, records every tour id of that run in `meta.tours`.

The replay action runs one tour, chosen by the user, and records nothing (as today). Why one run on
the first visit: two tours in a row would show two "Done" buttons for what the user perceives as one
introduction.

### D5. The help panel lists one replay button per tour of the screen

`currentTour` becomes `currentTours`: the tours that apply to the screen on display (D4 step 1,
without the seen filter). The panel shows a plain list of Spartan buttons, one per tour, each labelled
"Replay the tour: <title>". With no applicable tour, the list is hidden. The panel keeps closing
itself before a tour starts. Why buttons and not a menu: a screen has at most two tours (the general
one and its own), and a dropdown menu would add its Spartan import to the initial bundle for no gain.

### D6. Videos in general chapters

- Steps files: `docs/manual/<lang>/videos/<slug>.yaml`, same format.
- Media: `docs/manual/media/<slug>.mp4`.
- Publication: `frontend/public/manual/general/<slug>.mp4`. The `general` folder reuses the
  `general.` namespace the compile already reserves for chapter ids.
- Recording: `pnpm manual:record --general [lang]`. A flag and not a `general` bounded-context name,
  so the recorder never confuses it with a real bounded context.

The general video records create, edit and delete on the accounts screen (`/iam/account`), because
`iam` is a core bounded context present in every installed project, and every end user understands
the list, create, edit and delete of a user account even without access to that screen. The general
content is written once in aurora-catalyst and shipped identical to every project.

### D7. Distribution needs no packager change

`docs/manual/**` travels in the `docs/**` mirror of the monorepo template, so `catalyst new` installs it
and `catalyst upgrade` merges it (the project may adapt the text). The revised `tools` chapter travels
in its manual sidecar. The frontend and backend `@aurora/modules/manual` changes travel in their
application templates. The packager run regenerates all of them; nothing in `scripts/packager/`
changes.

### D8. Test strategy

Test-first on every hand-written piece:

- Compile and recorder: `pnpm test:manual` (`compile.test.ts`, `record.test.ts`): general tours and
  videos accepted, `screen` and role validation, `general.<screen>` ids, publication path.
- Frontend: `pnpm --filter aurora-front test` scoped with `--include` to
  `src/@aurora/modules/manual/` (runner, `ManualService`, help panel specs): anchor detection, merged
  first-visit run, recorded ids, replay buttons, replay of one tour.
- Backend: `pnpm --filter aurora-back test src/@aurora/modules/manual/` (index handler returns
  `title` and `screen`).

## Risks / Trade-offs

- [A form in a dialog (`dialog-frame`) opens without a navigation, so the general form tour does not
  start there] → Accepted: the user meets the form tour on the first page form, and the replay
  buttons list it only on screens where the anchor is present. Revisit when a user reports it.
- [A project edits a generated template and removes the `table` or `save` mark] → The general tour
  simply does not apply on that screen; the screen still works. Visible in the screen, no net added.
- [The general chapters describe the controls of the templates; a template change can make them
  wrong] → One place to fix instead of one per chapter.
- [Users who already saw `tools.key-value` lose nothing, but the revised Key Values tour has fewer
  steps] → None needed: `meta.tours` keeps its format and ids.

## Migration Plan

No data migration: `meta.tours` keeps its format, and bounded-context tour ids do not change.
Installed projects receive the change with `catalyst upgrade` (scaffold and `@aurora`) and
`catalyst add tools --force` (revised `tools` chapter). Rollback is a revert of the PR.
