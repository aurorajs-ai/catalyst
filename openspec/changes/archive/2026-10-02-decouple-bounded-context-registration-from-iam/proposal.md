## Why

`tools` cannot ship as its own `catalyst add` package because the backend packages form a dependency
cycle. `tools` depends on identity, because `backend/src/@api/tools/tools.seeder.ts` injects
`IAM_BOUNDED_CONTEXT_SEEDER` and `IAM_PERMISSION_SEEDER` to register its bounded context and its
permissions. Identity depends on `tools`, because `o-auth` reads the impersonation deny-list through
`TOOLS_KEY_VALUE_CONFIG` (`o-auth-create-impersonate-token.handler.ts:66`) and seeds its key through
`TOOLS_KEY_VALUE_SEEDER` (`o-auth.seeder.ts`). The first arrow is not specific to `tools`. The
generator template `__bounded_context_name__.seeder.ts.eta` emits the same IAM import into every
bounded context, and 17 of the 20 seeders under `backend/src/@api/*/` carry it.

The first arrow only hands data to IAM and waits for no answer, so it does not need a port. This change
removes that arrow. Each BC declares its bounded context and its permissions. IAM, when it is installed,
collects every declaration at boot. The second arrow is a real runtime dependency and stays.

## What Changes

- **New framework contract in `@aurorajs.dev/core-back`**: `BoundedContextDeclaration`, a class with
  readonly `boundedContexts: SeederBoundedContext[]` and `permissions: SeederPermission[]`. A BC module
  provides one instance, built from its existing `@app/<bc>/<bc>.seed.ts`. The declaration carries only
  the BC and its permissions. It carries no role assignment, no business or catalog data and no
  key-value config. New core-back MINOR, and the scaffold's core-back floor rises to it.
- **New IAM collector**: at `onApplicationBootstrap`, a provider of `IamModule` discovers every
  `BoundedContextDeclaration` through Nest's `DiscoveryService`. It awaits one upsert of all declared
  bounded contexts, then one upsert of all declared permissions, with the same conflict options the
  seeders pass today. Without IAM nothing collects the declarations, and they stay inert.
- **BREAKING (generated code)**: the generator no longer emits `<bc>.seeder.ts`. The BC module template
  provides the declaration instead of the seeder.
- **BREAKING (cross-BC surface)**: removed `IAM_BOUNDED_CONTEXT_SEEDER` and `IAM_PERMISSION_SEEDER` with
  their ports, adapters, bridge providers, `BridgesModule` entries, `wireBridgesModule` entries,
  packager clean-steps and packaged mirrors. Measured: those tokens have no other user. The
  `IAM_*_WRITER` ports used by `hub-per-app-permission.seeder.ts` stay.
- **Removed**: the 13 seeders that only register a BC and its permissions (12 generated ones plus the
  hand-written `storage-account.seeder.ts`). The four seeders that also seed other data keep that part
  and lose their IAM part: `business-partner-portal`, `o-auth`, `production-planning` (key-values, and
  processes for `production-planning`) and `reporting` (report categories and the system-report
  loader).
- **BREAKING (CLI surface): one `catalyst add <package>` command and one package catalog.**
  - `catalyst add back|front` is replaced by `catalyst add [PACKAGE] [-f] [-v]`, where `PACKAGE` is an
    optional positional argument. The command prompts only when `PACKAGE` is omitted, so it can also
    run non-interactively.
  - `BACK_PACKAGES` and `FRONT_PACKAGES` are merged into one `PACKAGES` catalog. Each entry declares
    the halves it has (`halves: ['back']` or `['back', 'front']`), and the CLI never probes template
    directories to find them.
  - Installing a package always installs every declared half, backend first. So the owner's rule — a
    BC installed in the backend has its frontend installed too — holds by construction.
  - `authorization-code` is the one back-only package (measured: it ships no frontend tree).
- **New `tools` package**: `tools` becomes its own catalog entry with both halves. It ships with
  packager scripts for backend and frontend, a rewritten backend installer (the current one is stale
  and unreachable) and a new frontend installer.
- **Identity carries `tools`**: `identity` becomes `members: ['iam', 'o-auth', 'tools']`, because
  `o-auth` reads `tools` at runtime. The backend and frontend identity installers run the same `tools`
  wiring as the `tools` installers.
- **Removed dead installer**: `installers/ms-entra-id.ts`. No catalog entry reaches it, and it targets
  the pre-restructure `@app/modules/` layout.
- **Intended usage after this change** (owner). Only `add` and the catalog change here.
  - `catalyst new <app>` creates a clean backend and frontend. It does not change in this change.
  - A satellite app needs no package. The `aurora-hub` strategy already ships in both scaffolds and is
    activated with `OAUTH_STRATEGY=aurora-hub`.
  - An app with its own authentication runs `catalyst add identity`.
  - An SSO app runs `catalyst add identity` plus a future `entra-id` package, which is out of scope.
- **Reference pattern**: the declaration plus the collector becomes the documented way to break a
  cross-BC dependency in which one BC only hands data to another. A dependency that needs an answer
  at runtime keeps the port and adapter. This is documented in `catalyst-cross-bounded-context-ports`
  and in the doc comment of the core-back class.

## Capabilities

### New Capabilities

- `bounded-context-declaration`: the declaration contract, how a BC module provides it, the IAM
  collector, behaviour with and without IAM, and the generator output that replaces the BC seeder.

### Modified Capabilities

- `cross-bc-ports`: adds the boundary between a data hand-off with no answer (declaration and
  collector) and a dependency that needs an answer (port and adapter).
- `package-installer-cli`:
  - replaces `catalyst add back|front` and the two catalogs with `catalyst add [PACKAGE]` and one
    catalog with declared halves (back-only case included), installed backend first;
  - adds the `tools` package (installers for both halves, packager);
  - makes identity carry `tools`, with both identity installers running the `tools` wiring;
  - removes the seeder bridges from the identity wiring;
  - makes the `@bridges/providers` barrel additive across installers.
- `storage-account-iam-seeding`: the BC and its permissions reach IAM through a declaration, not
  through the IAM seeder ports.
- `drizzle-codegen-repository`: removes the requirement on the emitted seeder's upsert, because the
  seeder is no longer emitted.
- `business-partner-portal-modules`: the BC and its permissions are declared. The seeder keeps only the
  key-values.
- `production-planning-modules`: the BC and its permissions are declared. The seeder keeps the processes
  and the key-value.

## Business rules affected

- BR-IAM-ROLE-003 — mantiene. The collector creates permissions through the same bulk handler the
  seeder adapter used, with `roleIds` as each seed declares them. Every seed declares `roleIds: []`,
  which is case 15 of the rule (create a permission with no role, no check).
- BR-OAUTH-CREDENTIAL-001 — mantiene. `o-auth` still resolves the impersonation deny-list from the
  `tools` key-value store. Identity now carries `tools` as a member, so the key stays available.

No new rule. Checked `blueprint/iam/business-rules/`, `blueprint/o-auth/business-rules/` and
`blueprint/tools/business-rules/`. None of them governs bounded-context or permission registration at boot.

## Harness rules applicable

- HR-BRIDGES-002 (blocking) — COMPLY. The change adds no cross-BC import. The declaration lives in
  core-back. The collector imports only `@app/iam` and core-back. The removal of the seeder ports
  shrinks the `@bridges` surface. The `tools` bridges keep their location.
- HR-BARRELS-002 (blocking) — COMPLY. The installers import tokens from module barrels
  (`@bridges/tools/key-value/index.js`, `@bridges/iam/client/index.js`) and bridge consts from
  `@bridges/providers`. Adapters stay behind their `adapters/` sub-barrels.
- HR-BARRELS-004 (informational) — COMPLY. The collector is reached through the `@app/iam/shared`
  barrel. The new `shared/services/` directory carries both barrels.
- HR-MODULES-001 (blocking) — COMPLY. The declaration provider is added in place to each generated
  `<bc>.module.ts`. The collector is registered in `IamModule`. No new module is created.
- HR-CODEGEN-001 (blocking) — COMPLY. Generated modules and seeders are edited in place. Future output
  changes in the `.eta` template.
- HR-FLOWS-001 (blocking) — COMPLY. No protocol flow is added or changed under `@api/**`.
- HR-PERSISTENCE-001 (blocking) — COMPLY. The collector computes no update delta. It calls the bulk
  create handlers with an upsert conflict target.
- HR-ACL-001 (blocking) — COMPLY. No `as unknown as`. The collector passes the core-back
  `SeederBoundedContext` and `SeederPermission` types through.
- HR-ARTIFACTS-001 (informational) — COMPLY. The packaged mirrors and the scaffold's skill copies are
  regenerated with `node scripts/packager/publish.mjs` in the same change, so the drift gate stays green.

## Impact

- **core-back**: new `BoundedContextDeclaration` class (MINOR release). This path is supervised-only,
  so the change runs in an interactive session.
- **Backend**: 17 BC modules, 13 deleted seeders, 4 trimmed seeders, `IamModule` (collector plus
  `DiscoveryModule`), the `iam-bootstrap.seeder.ts` doc comment, `@bridges/iam/{bounded-context,permission}`,
  `@bridges/providers`, and `bridges.module.ts`.
- **CLI**:
  - **Breaking public surface.** `catalyst add back|front` is gone and the `add` signature changes.
    The repository records breaking CLI changes as `**BREAKING CHANGE**` entries under
    `## [Unreleased]` in `packages/cli/CHANGELOG.md` (precedent: the `catalyst load` rename). The
    release uses the interactive bump of `pnpm release:cli`, which must be a MAJOR (2.0.0 → 3.0.0). It
    happens after T-176 lifts the "NO PUBLICAR TODAVÍA" warning in `scripts/release-cli.ts`.
  - **Files touched:**
    - `commands/add/index.ts`;
    - `domain/config.ts`, where `PACKAGES` replaces `BACK_PACKAGES`/`FRONT_PACKAGES`;
    - `back.handler.ts` and `front.handler.ts`, as the two halves of one dispatch;
    - the module and seeder `.eta` templates;
    - the goldens in `test/generator/handlers/__fixtures__/excluded-create-baseline/`;
    - `packages/package-helpers.ts` and `front-package-helpers.ts`;
    - the `identity` and `tools` installers, backend and frontend;
    - the back-installer context;
    - the removal of `installers/ms-entra-id.ts`;
    - `docs/add.md`, regenerated by `oclif readme --multi`.
- **Packager**: new `scripts/packager/backend/tools.mjs` and `scripts/packager/frontend/tools.mjs`.
  In `backend/application.mjs`, the seeder clean-steps go away and the core-back floor rises. All
  mirrors under `packages/cli/src/templates/` are regenerated.
- **Skills and docs**:
  - `catalyst-cross-bounded-context-ports` and `catalyst-tools` cite the removed ports as their
    write-port example.
  - `catalyst-tools` also says that an app adding `tools` must bind `CustomFieldCatalogService` by
    hand, which the `tools` installer now does.
  - Both skills have tracked copies under `packages/cli/src/templates/backend/application/.claude/skills/`,
    and `REGISTRY.md` is regenerated.
  - Measured as needing no edit, because they already match the new signature or are generic:
    - `catalyst-cli` (`catalyst add <package-name>`, line 230, and its copy in
      `templates/monorepo`);
    - `catalyst-automation` (line 133);
    - `packages/cli/README.md` (generic link to `docs/add.md`).
  - Edited: the handler error messages that say "catalyst add backend/frontend", and `docs/add.md`
    (regenerated).
- **Acceptance criterion AC1 of Backlog task T-234 is reworded** (owner decision, 2026-10-01). It
  becomes a structural check, and the Backlog task text is updated outside this change. On a
  `catalyst new` + `catalyst add tools` assembly with no identity, no build error originates from a
  `tools` file, from `@bridges/providers`, or from the `tools` wiring entries; `catalyst add tools` adds
  no build error over a bare `catalyst new`; and no error comes from the removed `IAM_*_SEEDER` ports.
  The `IAM_*_WRITER` bridge errors that the bare scaffold template already carries belong to T-176's
  structural cleanup. The full compile of the scaffold stays with T-176's CI job, and its boot
  with T-225.
- **Related work — T-176** (`openspec/changes/verify-scaffolded-app-builds/`) depends on this change.
  This change takes over parts of T-176's revised design (branch commit c07910e3c), and T-176's
  artifacts are not edited here:
  - **Its D4 `tools` parts:** the `tools` publisher, identity membership, and the `wireBridgesModule`
    iam-barrel specifier.
  - **Its D5:** `catalyst add <scope> [package]` is superseded. This change defines the command
    signature, `catalyst add [PACKAGE]`, non-interactive when the package is given. T-176's CI job must
    therefore assemble with `catalyst add identity`, instead of
    `catalyst add back identity` + `catalyst add front identity`. T-176's D1, D2 and D5 must be revised
    when it resumes.

  T-176 keeps the structural scaffold clean-up (R1–R3), the silent packager functions, the CI job and
  the release warning. Booting a fresh scaffold end to end is T-225.
