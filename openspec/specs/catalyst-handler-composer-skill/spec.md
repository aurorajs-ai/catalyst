# catalyst-handler-composer-skill Specification

## Purpose
TBD - created by archiving change catalyst-handler-composer-skill. Update Purpose after archive.
## Requirements
### Requirement: Skill exists with canonical metadata

A skill SHALL exist at `backend/.claude/skills/catalyst-handler-composer/SKILL.md` with YAML
frontmatter that includes `name: catalyst-handler-composer`, a `description` field listing the
trigger phrases (composing a handler, writing create/update/find/delete handlers, `@Injectable()` +
`main()` method, refining `additionalApis` scaffolds, custom domain operation), and the standard
`license: MIT` plus `metadata.author: aurora` fields used by the other project skills.

#### Scenario: Skill frontmatter resolves

- **WHEN** the skill file is read by Claude Code's skill loader
- **THEN** the `name` field resolves to `catalyst-handler-composer`
- **AND** the `description` field includes explicit trigger phrases ("compose a handler",
  "handler.main()", "`@Injectable()`", "additionalApis")
- **AND** the frontmatter shape matches the one used by `catalyst-data-layer` and
  `catalyst-form-composer-auditor`

### Requirement: SKILL.md opens with a Step 0 — CLI-First Gate

The body of `SKILL.md` MUST begin with a "Step 0 — CLI-First Gate" section that appears BEFORE "When
to Use" and BEFORE the archetype pre-flight checklist. The gate MUST route every handler task
through one of three branches:

1. **Standard CRUD operation** → edit YAML (`operations` / `excludedOperations` / `excludedFiles`) +
   run `catalyst load back module --name=<bc>/<module> --force` to (re)generate the
   handler/service/resolver/controller/DTO files. Do NOT write the handler file by hand.
2. **Custom endpoint for a domain-specific action** → declare it in `additionalApis` + run
   `catalyst load ...` to scaffold the three files (controller + resolver + handler) + refine the
   scaffold following `references/additional-apis-workflow.md`.
3. **Hand-writing a file from scratch without CLI participation** → STOP and surface the decision to
   the user; this path is almost always wrong because the next regeneration will treat the
   hand-written file as user-modified and produce a `.origin` conflict.

The gate MUST direct the reader to `references/cli-first-workflow.md` for commands and YAML
switches, and to `references/additional-apis-workflow.md` for scaffold refinement.

#### Scenario: AI asked to add a new CRUD operation

- **WHEN** the AI is asked to implement a new create/update/delete/find/get/paginate operation for a
  module
- **THEN** Step 0 routes the AI to check `excludedOperations` in the module's YAML before writing
  any code
- **AND** Step 0 prescribes editing the YAML + running `catalyst load` to regenerate, rather than
  hand-writing the handler

#### Scenario: AI asked to add a custom endpoint

- **WHEN** the AI is asked to implement a custom verb (e.g., "activate", "approve", "change status")
- **THEN** Step 0 routes the AI to declare the endpoint in `additionalApis` in the YAML
- **AND** Step 0 prescribes `catalyst load` to scaffold controller/resolver/handler, followed by
  refinement per `references/additional-apis-workflow.md`

#### Scenario: AI about to hand-write a controller/resolver/handler file that does not exist

- **WHEN** the AI is about to create a new `*.controller.ts`, `*.resolver.ts`, or `*.handler.ts`
  file that the CLI could generate
- **THEN** Step 0 stops the action and surfaces the choice to the user
- **AND** the gate points to the YAML + `catalyst load` path as the default-correct alternative

### Requirement: SKILL.md pre-flight table routes existing handler files to their archetype reference

After Step 0 routes the task through the CLI, `SKILL.md` MUST contain a pre-flight checklist that
maps each supported handler file pattern to the required reference file. The table MUST cover seven
rows: the six standard CRUD patterns (`*-create-*.handler.ts`, `*-update-*.handler.ts`,
`*-find-*-by-id.handler.ts`, `*-find-*.handler.ts` without `-by-id`, `*-get-*.handler.ts`,
`*-paginate-*.handler.ts`, `*-delete-*.handler.ts`) and one row for `additionalApis` handlers
pointing to `references/additional-apis-workflow.md`. The table MUST carry a preamble clarifying it
applies only when the target file already exists on disk (the CLI generated it); otherwise the
reader goes back to Step 0.

#### Scenario: AI about to edit an existing update handler

- **WHEN** the AI is about to edit a file matching `*-update-*.handler.ts` that already exists on
  disk
- **THEN** the pre-flight checklist in `SKILL.md` directs it to read `references/update-handler.md`
  first
- **AND** the skill does not emit handler code until that reference has been consulted

#### Scenario: AI about to edit a scaffolded additionalApis handler

- **WHEN** the AI is about to edit a handler that was generated from an `additionalApis` entry (the
  file exists, its constructor has `// TODO: inject services`, its body has
  `// TODO: implement business logic`)
- **THEN** the pre-flight checklist directs the AI to `references/additional-apis-workflow.md`
- **AND** that reference describes the five refinement phases (payload type, auth, return type,
  service injection, business logic)

### Requirement: Six reference files cover CRUD archetypes, CLI workflow, and additionalApis workflow

Six companion files SHALL exist at `backend/.claude/skills/catalyst-handler-composer/references/`:
four CRUD archetype files (`create-handler.md`, `update-handler.md`, `read-handler.md` covering
findById / get / paginate, `delete-handler.md`), plus `cli-first-workflow.md` (YAML switches +
`catalyst load` command + lockfile interaction) and `additional-apis-workflow.md` (scaffold shape +
emitted surface per layer + `excludedLayers` + CLI defaults + refinement phases + mutation/query
variants + conditional tenancy/i18n).

The four CRUD references MUST anchor their primary code example to the corresponding real handler
under `backend/src/@app/iam/tag/application/`. The `additional-apis-workflow.md` reference MUST
anchor its scaffold example to the real files generated from `iam/role`'s `inherit-permissions-role`
`additionalApis` entry (or include a synthesized example with an explicit note if that anchor is no
longer representative).

The `additional-apis-workflow.md` reference MUST describe the surface the CLI actually emits for an
entry, per layer: the REST controller (`rest`), the resolver and its query or mutation field in the
module SDL (`graphql`), the `@app` handler (`app`) and the frontend GraphQL document (`ui`), plus the
`@api`/`@app` barrel entries that register them. It MUST NOT claim that no GraphQL schema fragment is
produced. It MUST include a section on declaring a REST-only endpoint with
`excludedLayers: [graphql, ui]`, state that each layer is excluded only when listed (excluding
`graphql` does not exclude `ui`), and anchor that section to the `iam/user` `forgot-password` and
`reset-password` entries. Its packager mirror under
`packages/cli/src/templates/backend/application/.claude/skills/catalyst-handler-composer/references/`
MUST be byte-identical.

A file named `custom-domain-operation.md` MUST NOT exist in the references directory; its content
has been superseded by `additional-apis-workflow.md`.

#### Scenario: Reference example matches disk

- **WHEN** a reference file is read
- **THEN** its primary code example is copied from the corresponding handler or scaffold on disk at
  change-archival time
- **AND** any deviation from disk (for pedagogical clarity) is explicitly marked

#### Scenario: AI composes a create handler

- **WHEN** the AI reads `references/create-handler.md` to compose a new create handler
- **THEN** the reference preamble reminds the AI that the handler file must already exist
  (CLI-generated); otherwise go back to Step 0 of `SKILL.md`
- **AND** the example shows `@ApplySchema({ schema: FieldSchema, operation: 'create' })` and
  `@EmitEvent('pkg.entity.created')` decorators on `main(payload, handlerMeta?)`
- **AND** the reference shows the correct position for pre-persistence validation within the handler

#### Scenario: AI refines an additionalApis scaffold

- **WHEN** the AI opens `references/additional-apis-workflow.md` because it is editing a scaffolded
  additionalApis handler
- **THEN** the reference enumerates the files and declarations the CLI emits per layer (controller,
  resolver and SDL field, handler, frontend document, barrel entries) and the defaults the CLI
  chooses for the controller, resolver and handler (payload type, auth permission, return type,
  body stub)
- **AND** the reference describes the five refinement phases the AI executes, in order
- **AND** the reference covers both `resolverType: mutation` and `resolverType: query`, as well as
  conditional `hasTenant` / i18n branches
- **AND** the reference shows no `@Auditing()` parameter and no `repositoryOptions: { auditing }` in the emitted transports

#### Scenario: AI declares a REST-only endpoint

- **WHEN** the AI reads `references/additional-apis-workflow.md` to add an endpoint that must exist
  only over REST
- **THEN** the reference tells it to declare `excludedLayers: [graphql, ui]` on the `additionalApis`
  entry and regenerate, not to list resolver files in `excludedFiles` or trim the SDL by hand
- **AND** the reference points to the `iam/user` `forgot-password` and `reset-password` entries as
  the anchor

#### Scenario: The packager mirror matches the source

- **WHEN** the reference and its packager mirror are compared
- **THEN** they are byte-identical

### Requirement: cli-first-workflow.md documents the regeneration command and YAML switches

`references/cli-first-workflow.md` MUST document:

1. The canonical regeneration command: `catalyst load back module --name=<bc>/<module> --force` with
   the `-n` (`--name`) and `-f` (`--force`) aliases, the optional `--tests` (`-t`) flag to generate
   e2e test files, the `--verbose` (`-v`) flag, and the interaction with GraphQL type regeneration
   (triggered automatically unless `--noGraphQLTypes`).
2. The `excludedOperations` YAML switch: what operations the CLI recognizes (`count`, `create`,
   `createBatch`, `delete`, `find`, `findById`, `get`, `getRaw`, `paginate`, `update`,
   `updateAndIncrement`, `upsert`, `max`, `min`, `sum`), how removing an entry re-enables generation
   on the next `catalyst load`, and when to use this switch (operations the module fundamentally
   does not support).
3. The `excludedFiles` YAML switch: how specific file paths skip generation (fine-grained opt-out),
   how adding or removing a path changes what the CLI emits.
4. The interaction with lockfiles and `.origin` files: how `catalyst load` detects hand-edits via
   the integrity hash, when it produces a `.origin` file, and how that interacts with the
   file-writer flow.

#### Scenario: AI needs to add a CRUD operation the YAML excludes

- **WHEN** the AI is asked to add a `count` operation and notes `count` listed under
  `excludedOperations` in the module's YAML
- **THEN** `cli-first-workflow.md` instructs the AI to remove `count` from `excludedOperations` and
  run `catalyst load back module --name=<bc>/<module> --force`
- **AND** the reference explains what files the CLI will produce (handler + service + resolver +
  controller)

### Requirement: Anti-patterns section names CQRS, Value Object residue, and hand-writing CLI-generated files

`SKILL.md` MUST contain an explicit Anti-patterns section enumerating the following smells with
catalyst alternatives:

1. `@CommandHandler` / `@QueryHandler` + `execute()` → use `@Injectable()` + `main()`.
2. Injection of `ICommandBus` / `IQueryBus` → call `handler.main()` directly.
3. Construction of Value Objects → use declarative `FieldSchema` via `@ApplySchema`.
4. `aggregate.commit()` for event emission → use `@EmitEvent('topic.name')` decorator.
5. `/* #region AI-generated code */` markers in TypeScript → not implemented in catalyst's engine;
   omit.
6. Hardcoded enum values as strings → import the enum type from `domain/` and use the typed
   constant.
7. **Hand-writing a controller, resolver, or handler file the CLI would generate** → declare the
   operation in YAML (`operations` / `excludedOperations` for CRUD, `additionalApis` for custom
   verbs) and run `catalyst load back module --force` to regenerate.

#### Scenario: AI about to apply CQRS vocabulary

- **WHEN** the AI is about to write `@CommandHandler(CreateTagCommand)` or inject `ICommandBus`
- **THEN** the Anti-patterns section of `SKILL.md` names the smell and prescribes the catalyst
  alternative
- **AND** the AI uses `@Injectable()` + direct `handler.main()` instead

#### Scenario: AI considers a TypeScript preservation marker

- **WHEN** the AI is about to insert `/* #region AI-generated code */` inside a `.handler.ts`
- **THEN** the Anti-patterns section explains that catalyst's engine does not parse TypeScript
  preservation markers
- **AND** the skill instructs the AI to place custom code as normal handler code instead

#### Scenario: AI about to create a handler file from scratch

- **WHEN** the AI is about to create a new `*.handler.ts` file that the CLI could have generated
  from YAML
- **THEN** the Anti-patterns section identifies this as smell #7
- **AND** the AI is redirected to Step 0 for the YAML + `catalyst load` path

### Requirement: SKILL.md includes a "Where does the logic go?" decision tree

The body of `SKILL.md` MUST contain a decision tree that routes every kind of logic between handler
and service:

- Validation, business rule, or pre-check query → `Handler.main()`, placed before the service call.
- Persistence and event emission → `Service.main()` only.

#### Scenario: AI must decide where a repository lookup goes

- **WHEN** the AI needs to add a pre-persistence repository query (e.g., duplicate check)
- **THEN** the decision tree in `SKILL.md` routes the query to the handler, not the service
- **AND** the handler gains a repository dependency via constructor injection

### Requirement: Skill is registered in discovery artifacts

The skill MUST be registered in two places so Claude Code discovers it:

1. `backend/CLAUDE.md` — a new row in the "Skills (Auto-invoke based on context)" table with a
   trigger phrase ("Composing a handler in `@app/*/application/*/`") and the file path.
2. `.claude/skills/REGISTRY.md` — regenerated via the `catalyst-update-skill-registry` skill so the
   catalog matches disk.

The Project Skills Index one-liner at the bottom of `backend/CLAUDE.md` MUST list all six reference
files of `catalyst-handler-composer` (SKILL.md + the four CRUD archetype references +
`cli-first-workflow.md` + `additional-apis-workflow.md`).

#### Scenario: Auto-invoke fires

- **WHEN** a user asks to implement, write, or compose a handler
- **THEN** Claude Code loads `catalyst-handler-composer/SKILL.md` before producing code

#### Scenario: Registry in sync

- **WHEN** `.claude/skills/REGISTRY.md` is opened
- **THEN** an entry for `catalyst-handler-composer` exists under the backend scope with the correct
  description and path

### Requirement: catalyst-review-module references no longer point to non-existent skills

`backend/.claude/skills/catalyst-review-module/SKILL.md` MUST NOT reference skills that do not exist
on disk. References to `.claude/skills/aurora-criteria/SKILL.md` and
`.claude/skills/aurora-additional-apis/SKILL.md` — inherited from the aurora viejo port — MUST be
removed.

#### Scenario: Dead reference detection

- **WHEN** `catalyst-review-module/SKILL.md` is scanned for `.claude/skills/` references
- **THEN** every referenced skill path resolves to an existing file on disk
- **AND** no reference to `aurora-criteria` or `aurora-additional-apis` remains

### Requirement: catalyst-review-module references handler-composer when auditing handlers

`backend/.claude/skills/catalyst-review-module/SKILL.md` MUST include, in its "Load Applicable
Skills" section (or the equivalent step that enumerates applicable skills for an audit), a reference
to `catalyst-handler-composer` so that module audits touching handlers treat handler-composer as the
source of truth for handler shape.

#### Scenario: Module audit consults handler-composer

- **WHEN** `/review-module` runs against a module that contains handlers
- **THEN** the review-module skill's process explicitly loads `catalyst-handler-composer` as an
  applicable skill
- **AND** handler findings are compared against the handler-composer specification

### Requirement: catalyst-review-module uses catalyst vocabulary outside anti-pattern contexts

`backend/.claude/skills/catalyst-review-module/SKILL.md` MUST use catalyst vocabulary (`main()`,
`@Injectable()`, `@ApplySchema`, `@EmitEvent`, `FieldSchema`) when describing expected handler
shape. CQRS vocabulary (`execute()`, `@CommandHandler`, `@QueryHandler`, `commandBus`,
`aggregate.commit`, `Value Object`) MAY appear ONLY inside an explicitly-marked "anti-pattern" or
"legacy residue" subsection.

#### Scenario: Audit description refers to catalyst architecture

- **WHEN** `catalyst-review-module/SKILL.md` describes what handler shape to expect
- **THEN** it references `main()`, `@Injectable()`, and catalyst decorators
- **AND** CQRS vocabulary appears only in clearly-flagged anti-pattern sections

