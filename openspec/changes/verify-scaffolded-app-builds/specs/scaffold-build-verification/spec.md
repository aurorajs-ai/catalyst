## ADDED Requirements

### Requirement: The scaffold the CLI distributes builds

Continuous integration MUST assemble a throwaway project from the committed scaffold mirror and
**build it**, on both stacks. Freshness of the mirror is not evidence of correctness: at the time of
this change the mirror was perfectly in sync — the drift check was green — while
`templates/backend/application/src/app.module.ts` imported six `@api/*` modules the mirror does not
ship and `@bridges/bridges.module.ts` five more specifiers. A `tsc` over an assembled project is what
detects that class of defect.

#### Scenario: A scaffold with an unresolvable import fails the build gate

- **WHEN** the verification job assembles a project whose `app.module.ts` imports a module the
  scaffold does not contain
- **THEN** the backend build step fails and the job fails, naming the unresolved specifier

#### Scenario: A healthy scaffold passes

- **WHEN** the verification job assembles a project from a mirror whose wiring resolves entirely
  inside the scaffold
- **THEN** both the backend and the frontend build steps succeed and the job passes

#### Scenario: Both stacks are built, backend first

- **WHEN** the verification job runs to completion
- **THEN** it has run the backend build (`nest build`) and the frontend build (`ng build`) as separate
  steps, with the backend first, so a type error in the emitted backend fails before the slower
  Angular compilation starts

#### Scenario: The gate needs no database and no running service

- **WHEN** the verification job builds the assembled project
- **THEN** it completes without provisioning PostgreSQL, without decrypting any secret and without
  starting either application — the frontend's GraphQL types are generated from the backend's `.graphql`
  files on disk, not from a served schema

### Requirement: The scaffold is assembled through the CLI's own `new` command

The verification job MUST assemble the project by running `catalyst new` from a freshly built CLI, not
by copying template directories. `catalyst new` is part of the surface under verification: it resolves
the templates directory, copies the monorepo, backend and frontend trees, installs dependencies,
seeds the backend `.env` and generates the GraphQL types. A hand-rolled copy would verify the
templates while silently diverging from the assembler that ships to users.

#### Scenario: The job builds the CLI before scaffolding

- **WHEN** the verification job starts
- **THEN** it installs the CLI's own dependencies with `pnpm --dir packages/cli install --frozen-lockfile`
  and builds it with `pnpm cli:build`, because `packages/cli` is not a pnpm workspace member and
  `pnpm --filter` cannot reach it

#### Scenario: A broken assembler fails the gate

- **WHEN** `catalyst new` itself fails — a missing template directory, a failed install, a failed
  GraphQL type generation
- **THEN** the job fails at the scaffolding step, before any build step runs

### Requirement: The backend packager derives what to remove from structural signals

The packager MUST decide what to strip from the emitted backend wiring by resolving the imports it
finds, never by enumerating bounded-context names. Enumeration is the root defect this change
retires: `cleanAppModule()` and `cleanBridgesModule()` listed BCs by hand, so every bounded context
added after 2026-07-14 kept an import into a module the scaffold does not ship. The frontend packager
already derives from a structural signal (`./apps/` in the import specifier); the backend gains the
equivalent.

#### Scenario: A new bounded context needs no packager edit

- **WHEN** a bounded context is added to `backend/src/@api/` and the mirror is regenerated
- **THEN** the emitted wiring files carry no import into that bounded context, without anyone editing
  a list of names in the packager

#### Scenario: Imports that belong in the scaffold survive

- **WHEN** the clean steps run over the emitted backend wiring
- **THEN** every specifier that resolves inside the published tree is preserved — `@aurora/*`,
  `@nestjs/*`, the `@bridges/*` subtrees that do ship, and relative imports such as
  `./app.controller` — and only unresolvable ones are removed

#### Scenario: Removing an import removes its decorator entries

- **WHEN** an unresolvable module import is stripped from a wiring file
- **THEN** the identifiers it provided are also removed from the module decorator's `imports`,
  `exports` and `providers` arrays, leaving no dangling reference

### Requirement: An incomplete backend clean step aborts the packager

The backend packager MUST throw when a clean step leaves an unresolvable specifier behind in an
emitted wiring file, and the publish run MUST abort. The frontend has had this guard since its own
clean steps went structural (`FORBIDDEN_SUBSTRING = 'apps'` over `WIRING_FILES_TO_CHECK`); the
backend had none, which is why it emitted broken imports in silence for two weeks. `@api/` is an
absolute signal on the backend tree: it ships empty, so no `@api/` import may survive.

#### Scenario: A leftover unresolvable import aborts publishing

- **WHEN** the backend packager finishes its clean steps and a wiring file still contains a specifier
  that resolves to nothing inside the published tree
- **THEN** it throws an error naming the file and the offending specifier, exits non-zero, and
  `scripts/packager/publish.mjs` aborts the whole publish run rather than leaving a half-published CLI

#### Scenario: A clean tree reports the verification explicitly

- **WHEN** the clean steps leave no unresolvable specifier
- **THEN** the packager logs that the wiring files were verified, mirroring the frontend's
  `✓ Verified: no apps references in wiring files`

#### Scenario: The guard is unit-tested without running the whole packager

- **WHEN** the packager suite runs via `pnpm test:packager`
- **THEN** the resolution-and-guard logic is exercised directly from `scripts/packager/lib/`, so the
  guard is covered without executing the top-level publish scripts

### Requirement: The verification job runs without anyone remembering

The gate MUST fire on pull requests that touch the scaffold mirror or the packager, on a schedule
against the default branch, and on manual dispatch. A gate that depends on someone deciding to run it
is the failure mode this change exists to close — the packager stayed broken for two weeks precisely
because nothing fired. The schedule is not redundant with the path filter: a new release of
`@aurorajs.dev/core-back` or `@aurorajs.dev/core-front` can break the scaffold with zero changes in
this repository, because the scaffold ships no lockfile and resolves against npm at assembly time.

#### Scenario: A pull request that regenerates the mirror runs the gate

- **WHEN** a pull request modifies `packages/cli/src/templates/{backend,frontend,monorepo}/**`,
  `scripts/packager/**`, or the verification workflow itself
- **THEN** the verification job runs on that pull request

#### Scenario: External dependency drift is caught without a pull request

- **WHEN** no pull request touches the scaffold for days and a published Aurora core package changes
  in a way that stops the scaffold from building
- **THEN** the scheduled run against the default branch fails and surfaces it

#### Scenario: The gate can be forced before a release

- **WHEN** a maintainer is about to publish the CLI and wants the expensive gate on the exact commit
- **THEN** the workflow can be triggered manually via `workflow_dispatch`

#### Scenario: The workflow's path filter cannot silently narrow

- **WHEN** the packager suite runs
- **THEN** a test asserts that the verification workflow's `paths:` filter still covers every
  directory the gate must observe, the same protection `scripts/packager/drift-check-paths.test.mjs`
  gives the drift check

### Requirement: The publish path carries a real check instead of a manual warning

Releasing the CLI MUST run the fast structural guard before bumping the version, and the
`⚠️ NO PUBLICAR TODAVÍA` block in `scripts/release-cli.ts` MUST be gone. That comment is today the
only guardrail against publishing a CLI that scaffolds a project which does not compile; it is
replaced by an executable check, not by nothing. The full assemble-and-build gate is deliberately NOT
run inside the release script — it adds twenty minutes and a network dependency to a manual
operation, and `workflow_dispatch` already covers forcing it.

#### Scenario: The release aborts when the guard fails

- **WHEN** `pnpm release:cli` runs and the structural guard over the emitted wiring fails
- **THEN** the release aborts before the version bump, the commit, the tag and the publish

#### Scenario: A clean guard lets the release proceed

- **WHEN** the guard passes
- **THEN** the release continues through build, test, version bump, tag and publish as before

#### Scenario: No manual do-not-publish notice remains

- **WHEN** `scripts/release-cli.ts` is read after this change
- **THEN** it contains no `NO PUBLICAR` notice, and its header points at the verification gate as the
  mechanism that keeps a broken scaffold from being published
