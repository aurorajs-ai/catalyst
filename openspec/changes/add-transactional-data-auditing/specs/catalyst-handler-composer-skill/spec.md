# Spec Delta

## MODIFIED Requirements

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
