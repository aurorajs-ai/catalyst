---
name: catalyst-user-manual
description: >
  Writes and maintains the END-USER manual of an Aurora application: one Markdown chapter per screen
  and language under `cliter/<bc>/manual/<lang>/`, its guided-tour file (`tours/<chapter>.yaml`), a per-BC concepts chapter, the guided-action file (`actions.yaml`), a release log per bounded context, and the PRD
  reconciliation that precedes the first manual. Holds the content rules (user-visible behavior only,
  never internals), the chapter template, the release-log format and the four authoring stages run
  by the `/manual:*` commands. Trigger: `/manual:reconcile-prd`, `/manual:write`, `/manual:release`;
  writing, reviewing or updating any file under `cliter/*/manual/` or `docs/manual/`; guided tour, recorrido guiado, `data-tour`; concepts chapter, guided actions (`actions.yaml`); "manual de
  usuario", "user manual", "help chapter", "release notes", "novedades de la versión", "changelog
  for users", reconciling a PRD with what was built — EVEN IF the user does not name this skill.
  Does NOT cover the manual reader, search or assistant code (see the change
  `add-in-app-user-manual`), nor developer documentation or business rules
  (`business-rules-guard`).
license: MIT
metadata:
  author: aurora
  version: '1.0'
---

## When to Use

- A release is coming and the manual of one or more bounded contexts must be written or updated.
- A PRD must be aligned with what was actually built before the first manual is written.
- Someone edits or reviews a chapter under `cliter/<bc>/manual/<lang>/` or `docs/manual/<lang>/`.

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

The dossier (`pnpm manual:dossier <bc> [vA..vB]`) lists the evidence per module. Read it in this
order, and let the later source win when two disagree:

1. **PRD** (aligned by stage 1) — the intent and the vocabulary of the business.
2. **Tasks** — what was decided while building; acceptance criteria are good raw material for steps.
3. **Business rules** (`cliter/<bc>/business-rules/<module>.md`) — behavior in Spanish prose, ready to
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

One file per module screen: `cliter/<bc>/manual/<lang>/<module>.md`. The `route` is the module's url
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
- Leave out controls that do nothing on this screen (a selection checkbox with no bulk action).
- Write in the language of the folder (`es/` in Spanish, `en/` in English), with the terms the
  screen uses in that language.

General chapters (getting started, concepts) live in `docs/manual/<lang>/`, carry no frontmatter,
and are listed first in file-name order (`01-primeros-pasos.md`).

## Recorded examples

A video is recorded by a script from a steps file, never by hand. The chapter holds the marker, the
steps file holds what the recording does, and `pnpm manual:record` turns it into
`cliter/<bc>/manual/media/<slug>.mp4` (versioned in git).

One steps file per video and language: `cliter/<bc>/manual/<lang>/videos/<slug>.yaml`. The slug is
lowercase letters, digits and hyphens, and matches the marker `<!-- video: <slug> -->` of a chapter in
the same bounded context and language.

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
authored beside its chapter, never in the frontend code: `cliter/<bc>/manual/<lang>/tours/<chapter>.yaml`,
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
- `target` is the FULL value of a `data-tour` attribute that the screen's template already carries
  (`data-tour="tools.key-value.main-action"`). The generated templates carry six roles,
  `<bc>.<module>.<role>`: `header`, `help`, `main-action`, `filter`, `table` and `save`. Read it from the frontend module under
  `frontend/src/app/domains/admin/apps/<bc>/<module>/`; never invent a target the template lacks.
  A target missing on screen (for example hidden by a permission) is skipped at runtime.
- `title` and `text` are end-user words in the language of the folder, with the labels the screen
  shows, and follow the same content rules as the chapter. Keep a tour to the handful of elements that
  explain the screen: a short title and one or two sentences each.
- Quote a `title` or `text` that contains `: ` or starts with a YAML symbol.

## Concepts chapter

One per bounded context and language: `cliter/<bc>/manual/<lang>/concepts.md`, with `route: /<bc>` like
the release log, so it compiles with no extra code and only reaches users who may open the bounded
context. Screen chapters answer «how do I»; this one answers «what is».

```markdown
---
route: /invoicing
---

# Conceptos de facturación

Una o dos frases: qué cubre este contexto y para quién.

## Factura

Definición en palabras del usuario. Relación con otros conceptos: [albarán](#albarán).

## Estados de una factura

| Estado | Qué significa | Cuándo pasa a este estado |
| --- | --- | --- |
| En revisión | ... | ... |
```

- Belongs: the business terms of the bounded context as the user sees them; states and what each
  means; the cases that move a record into each state (when an invoice becomes blocked) with the
  fixed business values they involve; relations between concepts; links to the screen chapters.
- A configurable value (key-value, a setting) is named, never copied, so a change without a deploy
  does not leave the chapter wrong.
- Does not belong: steps (they live in the screen chapters), field names, data.
- Source: read the BC's business rules (`cliter/<bc>/business-rules/`) to get the cases right and
  rewrite them for the user, without `BR-` ids, internal names or implementation references.
- Same template rules as a chapter: one H1, one H2 per concept or group of states.

## Guided actions

The help assistant may offer a button that takes the user to a screen. It offers only what the BC
declares in `cliter/<bc>/manual/actions.yaml`, one file per bounded context (not per language),
compiled with the manual. A screen without declaration offers nothing; nothing is inferred.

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
- `label` has one text per language in which the bounded context has a manual; a missing language
  fails the compile. Write it as the button reads: a short verb phrase in the screen's words.
- Each action reaches the sections of the chapter whose `route` equals the action's `route`; declare
  the `/<bc>` route only for actions of the concepts chapter or the release log.
- Belongs: actions that open a screen or its creation form, and the tour to start.
- Does not belong: prefill values (a later change adds them), actions that write, delete or approve,
  free-text values, record ids.

## Release log format

One file per bounded context and language: `cliter/<bc>/manual/<lang>/releases.md`. Its `route` is
the bounded context's root url in the navigation tree (`/<bc>`), so it compiles like any chapter and
is visible to whoever may open the bounded context. Newest entry first; every bounded context uses
exactly these headings:

```markdown
---
route: /tools
---

# Novedades

## v1.1.0 — 2026-11-12

### Nuevo

- Puedes asignar un buzón a cada sociedad. [Ver buzones](/manual/tools.mailbox)

### Cambios

- La lista de procedimientos muestra la fecha de la última ejecución.

### Retirado

- La exportación a CSV de la lista de campos personalizados.
```

Leave out a heading with no items. Bug fixes enter only when the user saw the bug. A bounded context
with an empty dossier for a release gets no entry.

## Version lines

- **aurora-catalyst** keeps no release log: a package manual describes the package's current state,
  and the version of `@aurorajs.dev/catalyst-cli` that ships it identifies it. Stage 4 runs in
  installed projects.
- **An installed project** releases with `pnpm release` (tag `vX.Y.Z`), which is the version the
  user sees in the sidebar. Release log entries use that version.

## The four stages

Each command runs the dossier script, then one sub-agent per module with that module's slice of the
dossier and this skill's path. Sub-agents write files; a person reviews them in the pull request.

| Stage | Command | Writes |
| --- | --- | --- |
| 1. Align the PRD | `/manual:reconcile-prd <prd-path>` | The PRD: what was built, what changed, what was not built |
| 2. First manual | `/manual:write <bc> [lang]` | `cliter/<bc>/manual/<lang>/<module>.md`, plus its tour and video steps files, `concepts.md` and `actions.yaml` |
| 3. Release log | (part of stage 4) | `cliter/<bc>/manual/<lang>/releases.md` |
| 4. Later releases | `/manual:release <vA>..<vB> [lang]` | Changed chapters + one release log entry per changed bounded context |

Skip the pseudo-modules the dossier reports with no screen of their own (`_bc`, `shared`) as chapter
targets; their evidence still informs the chapters of the real modules.

## Commands

```bash
pnpm manual:dossier tools               # first release: all sources of the bounded context
pnpm manual:dossier tools v1.0.0..v1.1.0 # later release: only what changed
pnpm manual:record tools es             # record the videos of a bounded context, before the compile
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
