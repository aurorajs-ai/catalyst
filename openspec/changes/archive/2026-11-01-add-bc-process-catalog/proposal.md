> Backlog task: T-350

## Why

The business processes of a bounded context — a user goal reached across several screens, such as
granting a person access in `iam` — have no home that describes the current state. They are born in
a PRD (`## Flujo`), which nobody keeps current after its pieces ship, and the manual dossier reaches
PRDs only through the `documentation` field of tasks. Measured on 2026-11-01 while writing the `tools`
and `iam` manuals: neither dossier held a PRD of its own (only the ACME portal PRD and the
help-center change, cited by unrelated tasks), so the process-coverage check of `/manual:write` ran
against nothing. OpenSpec specs cannot fill the gap: 266 of 432 labelled tasks (62 %) take
`path:direct` and never update a spec, and a spec describes one capability while a process crosses
several. `blueprint/<bc>/CONTEXT.md` mixes developer notes with restated business rules
(`tools` «Key Business Rules» repeats `BR-TOOLS-MAILBOX-*`) and handler-level «Main Flows», and no
hook or script reads or validates it.

## What Changes

- New per-BC catalog `blueprint/<bc>/processes.yaml`: each process declares a stable `id`, a one-line
  `goal`, ordered `steps` (a screen of the navigation tree, optionally `optional: true`), the `rules`
  that limit it (business-rule ids) and a `status` (`planned | active | retired`). Identifiers only,
  plus the goal sentence; the narrative stays in the manual.
- A validator checks the catalog: ids unique per BC, every screen present in the BC navigation tree,
  every rule id present in `blueprint/business-rules-index.json`, and every `active` process narrated by
  exactly one manual section carrying the marker `<!-- process: <id> -->`.
- The manual dossier reads `processes.yaml` and the process-coverage check of `/manual:write` and
  `/manual:release` becomes a deterministic check of the validator, replacing the PRD-based list.
- `CONTEXT.md` becomes developer prose only: «Key Business Rules» is removed (each entry is covered by
  the catalog or becomes a `proposed` rule), «Main Flows» is split into processes, rules and technical
  notes. **BREAKING** for readers that expect those sections.
- A skill `processes-guard`, with the commands `/processes:check` and `/processes:document` (named as
  `business-rules-guard` and its `/business-rules:*` commands), holds the catalog format and how to
  draft, update or check a process. It is loaded by a path rule
  on `blueprint/*/processes.yaml`, by an acceptance criterion that `catalyst-backlog` adds to every task
  labelled `bc:<bc>`, and by a `## Processes affected` section of SDD proposals.
- `blueprint/*/processes.yaml` joins the soft list of `scripts/backlog/guards.ts` (`HUMAN_REVIEW_PATHS`):
  a pull request that changes a process is marked for human review, which is the approval.
- A command `/processes:document <bc>` drafts the initial catalog of a BC and migrates its
  `CONTEXT.md`. Pilots: `tools` and `iam`, whose manuals already narrate processes.
- The skill, rule and command ship to installed projects through the CLI monorepo templates, beside
  the business-rules ones.

## Capabilities

### New Capabilities

- `bc-process-catalog`: the per-BC process catalog — file, fields, identity and citation, lifecycle
  states, validation, how it is drafted and kept current, and its one-way relation to business rules.

### Modified Capabilities

- `user-manual-authoring`: the dossier holds the BC processes; process coverage is checked against
  the catalog through the section marker instead of being listed from PRDs.
- `backlog-task-lifecycle`: a task labelled `bc:<bc>` carries the process-review acceptance criterion.
- `backlog-task-dispatcher`: the soft list that marks a pull request for human review includes
  `blueprint/*/processes.yaml`.

## Processes affected

- `tools.set-up-custom-field` — added (`active`).
- `iam.grant-access` — added (`active`).

## Business rules affected

The catalogs cite rules by id and never restate or change them. Rules cited by the pilot processes:

- `BR-TOOLS-CUSTOM-FIELD-001` — mantiene
- `BR-TOOLS-CUSTOM-FIELD-004` — mantiene
- `BR-TOOLS-CUSTOM-FIELD-005` — mantiene
- `BR-TOOLS-CUSTOM-FIELD-006` — mantiene
- `BR-TOOLS-CUSTOM-FIELD-008` — mantiene
- `BR-IAM-ROLE-004` — mantiene
- `BR-IAM-ACCOUNT-007` — mantiene
- `BR-IAM-ACCOUNT-013` — mantiene
- `BR-IAM-ACCOUNT-015` — mantiene

### Nuevas

Laws stated by the pilot `CONTEXT.md` files that no rule covered:

- BR-TOOLS-MIGRATION en `tools/migration` — Solo se instalan las migraciones activas y no instaladas, por `executionOrder`, en una única operación de todo o nada; instalar o desinstalar nunca cambia `Activo`
- BR-TOOLS-PROCEDURE en `tools/procedure` — Solo se despliegan los procedures activos nuevos o cambiados, y de cada nombre solo la versión más alta, en una única operación de todo o nada
- BR-TOOLS-KEY-VALUE en `tools/key-value` — Un valor SECRET se guarda cifrado y ninguna lectura lo devuelve en claro; una clave inactiva se comporta como inexistente
- en `iam/account` — El email, el username y el código de una cuenta son únicos al crearla y al actualizarla
- en `iam/account` — Al crear una cuenta, quien la crea debe tener todos los permisos de los roles que asigna, salvo con SUDO
- en `iam/account` — Al actualizar una cuenta USER, una contraseña vacía conserva la actual
- en `tools/custom-field` — Cada valor de campo personalizado se valida contra su definición al guardarse: una definición desconocida o no asociada a la entidad se rechaza, el valor debe ser del tipo de la definición, un NUMBER se redondea a su `scale` y las opciones de SELECT y MULTISELECT deben estar entre las activas de la definición
- en `tools/custom-field` — `createBatch` y `upsert` rechazan cualquier elemento que traiga valores de campos personalizados
- en `tools/mailbox` — Un buzón que otro contexto referencia no se puede borrar, y el error no dice quién lo usa

## Harness rules applicable

None. No active harness rule's `byPath` pattern matches the touched paths (`blueprint/*/processes.yaml`,
`blueprint/*/CONTEXT.md`, `scripts/manual/**`, `scripts/backlog/guards.ts`, `.claude/**`,
`openspec/config.yaml`, `packages/cli/src/templates/monorepo/**`). HR-DOCS-001 governs only the
business-rules and harness-rules orientation READMEs.

## Impact

- New: `blueprint/<bc>/processes.yaml` (pilots `tools`, `iam`), the process skill, its path rule, the
  `/processes:document` command, the validator.
- Changed: `scripts/manual/dossier.ts` and the manual compile or a sibling validator,
  `.claude/skills/catalyst-user-manual/SKILL.md` and the `/manual:*` commands,
  `.claude/skills/catalyst-backlog/SKILL.md`, `scripts/backlog/guards.ts`, `openspec/config.yaml`
  (proposal rule for `## Processes affected`), root `CLAUDE.md` (BC documentation section),
  `blueprint/tools/CONTEXT.md`, `blueprint/iam/CONTEXT.md`, the CLI monorepo templates, the skill registry.
- Out of scope: migrating the other 18 `CONTEXT.md` files (one `/processes:document` run each, later),
  the help-center assistant (it keeps reading only the manual), and the value of `openspec/specs`
  (open question in the design).
