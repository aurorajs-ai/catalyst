---
name: catalyst-user-manual
description: >
  Writes and maintains the END-USER manual of an Aurora application: one Markdown chapter per screen
  and language under `blueprint/<bc>/manual/<lang>/`, its guided-tour file (`tours/<chapter>.yaml`), the guided-action catalog (`blueprint/<bc>/actions.yaml`, beside the manual, not inside it), and the PRD reconciliation that precedes the first
  manual. Holds the content rules (user-visible behavior only, never internals), the chapter template
  and the three authoring stages (the first two run by the `/manual:*` commands). Trigger: `/manual:reconcile-prd`,
  `/manual:write`;
  writing, reviewing or updating any file under `blueprint/*/manual/` or `docs/manual/`; guided tour, recorrido guiado, `data-tour`; guided actions (`blueprint/<bc>/actions.yaml`); "manual de
  usuario", "user manual", "help chapter", reconciling a PRD with what was built — EVEN IF the user does not name this skill.
  Does NOT cover the manual reader, search or assistant code (see the change
  `add-in-app-user-manual`), nor developer documentation or business rules
  (`catalyst-business-rules-guard`).
license: MIT
metadata:
  author: aurora
  version: '1.0'
---

## When to Use

- The manual of one or more bounded contexts must be written or updated.
- A PRD must be aligned with what was actually built before the first manual is written.
- Someone edits or reviews a chapter under `blueprint/<bc>/manual/<lang>/` or `docs/manual/<lang>/`.

## The reader is the end user

The manual is read inside the application by the people who use it, not by developers. Everything
below follows from that.

Write tasks, steps and visible outcomes. Leave out anything the user cannot see or act on:

| Write | Leave out |
| --- | --- |
| «Pulsa Guardar. La cuenta aparece en la lista.» | Field names (`isActive`, `tenantIds`), table or column names |
| «Después de varios intentos fallidos, la cuenta se bloquea durante un tiempo.» | Thresholds and parameters a rule keeps internal (5 attempts, 900 s) |
| «Solo los administradores ven esta opción.» — only when the PRD names that role | Permission keys (`iam.account.update`), roles by code, roles guessed from the code |
| Labels exactly as the screen shows them | Environment variables, endpoints, error codes, stack details |
| What the user types: formats and example values, in backticks (`área.apartado.nombre`, `{"activo": true}`) | Internal identifiers in backticks (`isActive`, `tenantIds`) |

Why the thresholds stay out: a business rule such as `BR-IAM-USER-003` keeps its numbers internal
because they are a defense. The manual tells the user what happens, never how to measure the
defense.

When the module depends on another bounded context (an `@bridges` port or an `@config` composition),
link to that bounded context's chapter instead of explaining it again: `[cuentas](/manual/iam.account)`.
A chapter id is `<bc>.<module>`; a section link is `/manual/<chapterId>#<chapterId>.<slug>`, where
`<slug>` is the slug of its H2: `[crear una cuenta](/manual/iam.account#iam.account.crear-una-cuenta)`.

## Sources and how much to trust each

The dossier (`pnpm manual:dossier <bc>`) lists the evidence per module. Read it in this
order, and let the later source win when two disagree:

1. **PRD** (aligned by stage 1) — the intent and the vocabulary of the business. The `processes` of
   the dossier (`blueprint/<bc>/processes.yaml`) are the list of processes the manual must cover; a PRD
   is evidence for them, never the list.
2. **Tasks** — what was decided while building; acceptance criteria are good raw material for steps.
3. **Business rules** (`blueprint/<bc>/business-rules/<module>.md`) — behavior in Spanish prose, ready to
   rephrase for the user. Use the `Enunciado`; skip `Implementa` and `Tests`.
4. **Code and the YAML** — the truth of what the screen does today.

Start from the screen, not from the dossier's file list (most of it is backend CRUD scaffolding):
the frontend module folder `frontend/src/app/domains/admin/apps/<bc>/<module>/` (`features/` holds
the list, detail and form components) and its labels:

| Labels | File |
| --- | --- |
| Generic words (buttons, toasts, confirmations, filters) | `frontend/public/i18n/<lang>.json` |
| The bounded context's own labels | `frontend/public/i18n/<bc>/<lang>.json` |
| Menu entries | `frontend/public/i18n/navigation/<lang>.json` |

Generic labels combine with the YAML's `front.gender`: the create button reads `{New.<F|M>}
{<Entity>}` («Nueva Clave-valor») and the toasts `{Created.<F|M>} correctamente`.

If the PRD promises something the code does not do, the code wins and the gap goes to the PRD
reconciliation, never into the manual.

## Findings go to the report, not into the chapter

The chapter describes the screen as it should be used. Some evidence points at the product instead;
write none of it as normal behavior, and list it in your report for the owner to decide:

- A label the screen shows untranslated («Key Values» on a Spanish screen): copy it as shown, and
  report it — the fix belongs in the i18n file.
- A behavior that looks like a defect (a form that shows an encrypted value, an action the YAML
  excludes but the screen offers): leave it out of the chapter and report it with file:line.
- A message you cannot see in the code with its exact text (a generic unique-constraint error):
  describe it in general words («la pantalla avisa de que la clave ya existe»), never quote a text
  nobody has seen.

## Chapter template

One file per module screen: `blueprint/<bc>/manual/<lang>/<module>.md`. The `route` is the module's url
in the navigation tree (`frontend/src/app/domains/admin/apps/<bc>/<bc>.navigation.ts`); the compile
fails on a route the tree does not have, and the chapter inherits that route's permission.

```markdown
---
route: /iam/account
---

# Cuentas

Una o dos frases: para qué sirve la pantalla y quién la usa.

## Crear una cuenta

1. Pulsa **Nueva cuenta**.
2. Rellena **Correo electrónico** y **Nombre de usuario**.
3. Pulsa **Guardar**.

La cuenta aparece en la lista y recibe un correo para elegir su contraseña.

<!-- video: crear-una-cuenta -->

## Desactivar una cuenta
...
```

- One H1 (the chapter title), one H2 per user task. The H2 text becomes the section id, so rename an
  H2 only when the task really changes: links and search results point to it.
- Steps are numbered, one action each, with the screen label in bold. Close with the visible result.
- A table is welcome when the user chooses between options (types, states); keep steps as a list.
- Mark where a process example fits with `<!-- video: <slug> -->` on its own line, after the steps
  and the visible result, only on tasks of several steps where seeing the screen move helps (see
  "Recorded examples"). The compile replaces the marker with a silent looping video, no player
  controls.
- Never write the menu path of the screen («Abre **Cuentas** en el menú **IAM**»): the compile writes
  it from the navigation tree at the start of the introduction, and the assistant receives it too. A
  step that reaches the screen starts on the screen instead.
- Declare a part of the path the tree cannot know with `<!-- nav: <translation.key>[, <translation.key>...] -->`
  on its own line inside the section: in a chapter with a route the names are appended to the screen
  path (a tab); in a general chapter they are the full path (a control of the shell). The compile
  replaces the marker with the path and resolves each key per language.

  | Belongs | Does not belong |
  | --- | --- |
  | A tab inside the screen: `business-partner-portal.legal-entity.Contacts` | The screen's own menu path (the compile already writes it) |
  | A control of the shell, in a general chapter: `navigation.Help` | Literal text instead of a key |
  | | A key without scope (`Save`): the first segment must name a translation scope |
- Leave out controls that do nothing on this screen (a selection checkbox with no bulk action).
- Write in the language of the folder (`es/` in Spanish, `en/` in English), with the terms the
  screen uses in that language.

General chapters (getting started, concepts, lists, forms) live in `docs/manual/<lang>/`, carry no
frontmatter, and are listed first in file-name order (`01-primeros-pasos.md`). A chapter id is
`general.<file base name>`: link `[Listados](/manual/general.02-listados)`.

## Generic behavior is written once

What every generated list and form share (search, filter, columns, export, row menu, create, edit,
delete, save, cancel, the toasts) lives ONLY in the general chapters `02-listados.md` and
`03-formularios.md`, with their general tours and video. A screen chapter documents its purpose,
its fields and their values, its rules and its own processes, and links the general chapters for
the generic actions instead of repeating them. Write a tour or a video for a screen only for what
is specific to it; when every element is generic, write no tour file.

## Processes across several screens

Some processes of the catalog cross several screens: to plan a campaign so the operators see it, the
user creates the campaign on one screen and assigns its lines on another. Explain such a process
in the chapter of the screen of its first mandatory step (the screen of a step is the `route` the dossier gives it, resolved from the `actions.yaml` of the bounded context): one H2 with the whole sequence, carrying the
marker `<!-- process: <id> -->` on its own line right under the heading (`<id>` is the process id of
`blueprint/<bc>/processes.yaml`), and at each step done
on another screen, a link to the section of that screen's chapter
(`[asignar las líneas](/manual/<bc>.<module>#<bc>.<module>.<slug>)`). The other chapters keep their
own sections and do not repeat the process, and they carry no marker for it. There is no chapter or
file type for processes. A process of one screen carries the marker on the H2 of its own section. A
task with no entry in the catalog stays in its chapter with no marker: the business end decides
whether a task is a process, not the number of screens (`catalyst-processes-guard`, «What a process
is»).

## Process coverage

Coverage is the result of `pnpm manual:compile` over `blueprint/<bc>/processes.yaml`, not a list the
orchestrator drafts. The compile fails when an `active` process has no marker in a language of a
bounded context with a manual, when a marker appears twice in a language, or when a marker names an
id that is not in the catalog or is not `active`. A bounded context with `active` processes and no
manual folder is reported as a warning, not as a failure. The orchestrator closes `/manual:write`
after every sub-agent has finished:

1. Run `pnpm manual:compile`. A failure names the process (`<bc>.<id>`) and the language, or the
   chapter: send it back to the sub-agent of the screen where the process starts.
2. The compile also fails on a link to a chapter or an H2 that does not exist, and names the file
   and the link: send it back to the sub-agent that wrote that chapter. A link to a bounded context
   with no chapter in that language is not checked: it points at an optional package the project
   did not install.
3. Put the compile warnings in the pull request body. A warning exists only for a bounded context
   with no manual folder (a missing marker in a bounded context with a manual is a failure, fixed
   in step 1), and lists its `active` processes:

```markdown
## Procesos sin cubrir

- tools.rotate-secret — el bounded context no tiene manual.
```

The orchestrator writes no section to close the list: the owner decides whether the manual must
cover each process. Leave the list out of the pull request body when the compile reports no warning.

## Recorded examples

A video is recorded by a script from a steps file, never by hand. The chapter holds the marker, the
steps file holds what the recording does, and `pnpm manual:record` turns it into
`blueprint/<bc>/manual/media/<slug>.mp4` (versioned in git).

One steps file per video and language: `blueprint/<bc>/manual/<lang>/videos/<slug>.yaml`. The slug is
lowercase letters, digits and hyphens, and matches the marker `<!-- video: <slug> -->` of a chapter in
the same bounded context and language.

A general chapter declares videos the same way: steps in `docs/manual/<lang>/videos/<slug>.yaml`,
MP4 in `docs/manual/media/<slug>.mp4`, recorded with `pnpm manual:record --general [lang]`. The
general video of create, edit and delete runs on `/iam/account` (`iam` exists in every project).

```yaml
route: /tools/key-value        # where the recording starts, session already open
setup:                         # optional: runs before recording, never shown
  - click: { role: link, name: Nueva Clave-valor }
steps:                         # required: recorded
  - click: { role: link, name: Nueva Clave-valor }
  - fill: { label: Clave, value: demo.mensaje.bienvenida }
  - select: { label: Tipo, option: Texto }
  - click: { role: button, name: Crear }
  - fill: { role: textbox, name: Filtrar por todas las columnas..., value: demo.mensaje }
  - expect: { role: cell, name: demo.mensaje.bienvenida }
```

| Step | Does | Extra property |
| --- | --- | --- |
| `click` | Clicks the control | none |
| `fill` | Types into the field | `value` |
| `select` | Picks an option of a select | `option` |
| `expect` | Waits until the control is visible; use it to end on the visible result | none |

- A step has exactly one kind. The target is `role` plus `name`, or `label`; nothing else.
- Use the words of the chapter and the screen, in the language of the folder. Matching is exact; a
  trailing required marker (`*`) in a label is tolerated.
- Quote any value YAML would read as a number or a boolean: `value` and `option` must be strings.
- Pick the role by what the control is: a button that navigates is often `role: link` («Nueva
  Clave-valor»); a field with no label, only a placeholder, is `role: textbox` with the placeholder
  as `name`.
- `setup` holds what the viewer does not need to see (a record the task edits or deletes). The
  recording starts from the default configuration of a fresh install, plus `setup`; those seeded rows
  may appear on screen.
- Demonstration data only: invent every value the steps type (`demo.mensaje.bienvenida`, «Hola desde
  la demostración»). Never a real name, host, address, secret or customer.
- A failed step stops the run and names the video and the step: fix the steps file, or the chapter
  and the steps together if a label changed.

Recording needs `npx playwright install chromium` once, `ffmpeg` and `psql` on the machine, and a
`backend/.env` with the database connection. Stop `pnpm dev` in the same checkout first: the
recorder rebuilds `backend/dist`, which that backend runs from. The cycle is in
`scripts/manual/README.md`.

## Guided tours

A screen may open a short guided tour of its main elements on the user's first visit. The tour is
authored beside its chapter, never in the frontend code: `blueprint/<bc>/manual/<lang>/tours/<chapter>.yaml`,
where `<chapter>` is the base name of the chapter that documents the screen (`key-value.yaml` for
`key-value.md`). The tour id is the chapter id (`tools.key-value`). A tour file without its chapter
fails the compile.

```yaml
steps:
  - { target: tools.key-value.header, title: Claves-valor, text: Aquí ves todas las claves de configuración. }
  - { target: tools.key-value.main-action, title: Crear una clave, text: Pulsa aquí para añadir una clave nueva. }
```

- Only the top-level key `steps`, a non-empty list in tour order. Each step has exactly `target`,
  `title` and `text`, all non-empty strings; a missing or unknown field fails the compile naming the
  file and the step.
- In a bounded-context tour, `target` is the FULL value of a `data-tour` attribute that the screen's template already carries
  (`data-tour="tools.key-value.main-action"`). The generated templates carry five roles,
  `<bc>.<module>.<role>`: `header`, `main-action`, `filter` and `table` on lists, `header` and `save` on forms.
  The `help` role belongs to the help action of the site header (`data-tour="layout.help"`, the same
  element on every screen), so a bounded-context tour never targets `<bc>.<module>.help`; only the
  general tours use the bare role `help`. Read it from the frontend module under
  `frontend/src/app/domains/admin/apps/<bc>/<module>/`; never invent a target the template lacks.
  A target missing on screen (for example hidden by a permission) is skipped at runtime.
- `title` and `text` are end-user words in the language of the folder, with the labels the screen
  shows, and follow the same content rules as the chapter. Keep a tour to the handful of elements that
  explain the screen: a short title and one or two sentences each.
- Quote a `title` or `text` that contains `: ` or starts with a YAML symbol.

### General tours

One general tour per screen kind and language, beside the general chapter that explains it:
`docs/manual/<lang>/tours/<chapter>.yaml` (`02-listados.yaml`, `03-formularios.yaml`). It adds one
top-level key, `screen: list | form`, and each `target` is a bare role (`header`, `help`,
`main-action`, `filter`, `table`, `save`), so one tour fits every generated screen of that kind.

```yaml
screen: list
steps:
  - { target: filter, title: Buscar y acotar, text: Escribe aquí para buscar en todas las columnas. }
```

- The id is `general.list` or `general.form`, the same in every language. `screen` is required here
  and rejected in a bounded-context tour; two general tours of one kind in one language fail.
- A general tour runs on a screen of its kind: a `form` shows `save`; a `list` shows `table` and no
  `save` (a list embedded in a form page does not make that page a list).
- A screen offers its general tour plus its own tour (if any); the first visit runs the unseen ones
  as one walk-through, and the "Guided tours" section of the help panel replays the one the user chooses.

## Guided actions

The help assistant may offer a button that takes the user to a screen. It offers only what the BC
declares in `blueprint/<bc>/actions.yaml`, one file per bounded context (not per language), compiled
with the manual. The file sits beside `<module>.module.yaml` (data model) and `processes.yaml`
(business processes), not under `manual/`: it is read by the assistant and the command palette, not
only by the manual. A screen without declaration offers nothing; nothing is inferred.

```yaml
- id: create-account              # unique in the whole manual, across BCs
  route: /iam/account             # a url of the navigation tree; its permission gates the action
  kind: create                    # open: the screen; create: its creation form
  tourId: iam.account             # optional: id of a compiled tour (the chapter id)
  label: { es: Crear una cuenta, en: Create an account }
```

- Top level is a list. Keys are exactly `id`, `route`, `kind`, `tourId` and `label`; any other key
  fails the compile naming the action.
- `route` must exist in the navigation tree. `kind` is `open` or `create`.
- `tourId` must be the id of a tour (`tours/<chapter>.yaml`) compiled in EVERY language of the
  bounded context; the tour comes from the declaration, never from the model.
- A `create` action on a list that opens its form in a dialog (the `main-action` control is
  `(click)="onNew()"`, not `routerLink="new"`) takes no `tourId`: the URL does not change, so the
  tour starts at once over the list behind the dialog (the dialog frame has no `header` target).
- `label` has one text per language in which the bounded context has a manual; a missing language
  fails the compile. Write it as the button reads: a short verb phrase in the screen's words.
- Each action reaches the sections of the chapter whose `route` equals the action's `route`.
- A declared action also appears in the command palette (groups Actions and "On this screen"), not only in the assistant. The palette is described in `frontend/src/@aurora/modules/command-palette/README.md`: four groups (actions, go to, manual, assistant) and two ports (`CommandPaletteNavigation`, `CommandPaletteAssistant`).
- Belongs: actions that open a screen or its creation form, and the tour to start.
- Does not belong: prefill values, the detail mode, actions that write, delete or approve, free-text values, record
  ids. A `prefill` key in the catalog fails the compile.

### What the CLI generates

`catalyst generate front module` appends the `create` action of the module to this file, so a new
screen does not wait for a person to write it:

- It appends and never rewrites: an entry whose id is `create-<module>`, or any `create` entry for
  the route `/<bc>/<module>` under another id, makes it write nothing. Comments, blank lines and the
  existing entries are kept as they are.
- It appends only when the bounded context has a manual (a `manual/<lang>/` directory) and the module
  keeps `create` in its `ui` layer.
- A module with `front.detailMode: dialog` gets no `tourId`; any other gets `tourId: general.form`.
- The labels are provisional (`Crear <module>` in `es`, `Create <module>` in any other language):
  polish them to the screen's words, in the same pull request.
- It creates the file when missing, never an `.origin`, and leaves a file marked `# ignored file`
  untouched. It does not remove the entry of a deleted module: the compile then fails naming the
  action and the route, and the fix is deleting that entry.

### `detailMode`

The compile also writes `detailMode` on a `create` action whose route has a module YAML: `dialog`
when the module declares `front.detailMode: dialog`, `view` otherwise (the generator's default, a
form in its own page at `<route>/new`). A person never declares it, and a `detailMode` key in the
catalog fails the compile. It is absent for an `open` action and for a route with no module YAML.
The runner goes straight to `<route>/new` for `view`; for `dialog` or no value it opens the list and
activates its create control.

### `prefill`

The compile writes `prefill` on every compiled action: a list of `{ field, options }`, one per field
the assistant may fill in the creation form, with the values it accepts. A person never declares it.
For a `create` action on `/<bc>/<module>` it is computed from `blueprint/<bc>/<module>.module.yaml`: the
`enum` and `boolean` properties, in declaration order, of a module that declares `hasAssistant: true`,
minus the `readOnly` ones and those declaring `hasAssistant: false`. An enum lists its `enumOptions`
in declaration order (an enum with none is not listed); a boolean lists `['true', 'false']`. The model
gets the options because no form is open when it proposes the action. It is `[]` for an `open` action,
for a module without the flag and for a route with no module YAML. The module flag is the opt-in; see `catalyst-schema`, "hasAssistant".

## The three stages

Each command runs the dossier script, then one sub-agent per module with that module's slice of the
dossier and this skill's path. Sub-agents write files; stage 2 ends with the coverage check
(see "Process coverage"); a person reviews them in the pull request.

| Stage | Command | Writes |
| --- | --- | --- |
| 1. Align the PRD | `/manual:reconcile-prd <prd-path>` | The PRD: what was built, what changed, what was not built |
| 2. First manual | `/manual:write <bc> [lang]` | `blueprint/<bc>/manual/<lang>/<module>.md`, plus its tour and video steps files, and `blueprint/<bc>/actions.yaml` (the CLI may have seeded it) |
| 3. Later changes | no command | The chapter, edited in the pull request of the feature from the task, the diff and the current chapter (see "Keeping a chapter current") |

## Keeping a chapter current

After the first manual, a chapter changes with the behavior it describes, and no separate log records
the change:

- A package bounded context (`iam`, `tools`, ...) changes its chapter in aurora-catalyst, and the
  chapter reaches an installed project with the package.
- A project's own bounded context edits its chapter, with AI assistance, in the same pull request as
  the feature.

### Sources of a later change

Stage 3 does not use the dossier: it covers the whole bounded context, not what changed. It reads three
sources, and the same trust order applies (the code wins):

1. **The task** — description and acceptance criteria: the intent and what was decided. The criteria
   are raw material for steps.
2. **The diff of the branch** (`git diff origin/main...HEAD`) — what changed in fact. When it
   disagrees with the task, the diff wins.
3. **The current chapter** of each touched module — the target. Edit it; never rewrite it from zero.

A change with no task (a Minor) has only the diff. A Minor can fix a behavior, so judge its diff with
the table below like any other.

### Judging whether a diff changes a chapter

Read the diff of the touched screens (the frontend module folder, its i18n files, the YAML `front:`
block, `actions.yaml`) and ask, in this order:

| The diff... | Changes the manual? |
| --- | --- |
| Adds or removes a screen, a menu entry or a user task (a button, a row action, a bulk action) | Yes: add or remove the chapter or its H2 |
| Changes the steps of a task: a new mandatory field, a new confirmation, a different order | Yes: edit the steps |
| Changes a visible outcome: a toast, a status a user sees, what the list shows after an action | Yes: edit the outcome |
| Introduces a rule a user can trip over (a blocked action, a validation with its own message) | Yes: say it in the task where it happens |
| Renames a label that the chapter quotes | Yes: update the quoted label |
| Adds, removes or changes a guided action (`actions.yaml`, `prefill`, `detailMode`) | Yes: update `actions.yaml` beside the chapter |
| Changes a step that a recorded video or a guided tour shows (`data-tour`, a moved control) | Yes: update the steps file or the tour, then run `pnpm manual:record` again |
| Changes styling, spacing, colors, or a label the chapter does not quote | No |
| Changes only internals: backend logic with no visible effect, performance, refactor, tests | No |

When in doubt, the question is: «would a person who follows the chapter today fail, or miss a thing
they can now do?». Yes → the chapter changes. Write the outcome on the task's criterion «Manual de
`<bc>` revisado» (see `catalyst-backlog`) as `sin cambios | actualizado <chapters>`.

### After the edit

The edit follows the same rules as a first chapter: if a video steps file changes, run
`pnpm manual:record` again for that bounded context; then run `pnpm manual:compile`, so the process
coverage check runs before the pull request.

Skip the pseudo-modules the dossier reports with no screen of their own (`_bc`, `shared`) as chapter
targets; their evidence still informs the chapters of the real modules.

## Commands

```bash
pnpm manual:dossier tools               # all sources of the bounded context
pnpm manual:record tools es             # record the videos of a bounded context, before the compile
pnpm manual:record --general es         # record the videos of the general chapters
pnpm manual:compile                     # validate: routes, structure, sanitizing, markers, MP4 files, tours and guided actions
pnpm test:manual                        # tests of the compile, dossier and record scripts
```

## Resources

- Content structure and readability: the `cognitive-doc-design` skill, when the session has it (it
  is a user-level skill, not part of the repository).
- Design and specs: `openspec/changes/add-in-app-user-manual/` (while active) or `openspec/specs/`
  (`user-manual-authoring`, `in-app-user-manual`, `guided-tours`).
- Scripts: `scripts/manual/dossier.ts`, `scripts/manual/compile.ts`, `scripts/manual/record.ts`
  (recording cycle in `scripts/manual/README.md`).
