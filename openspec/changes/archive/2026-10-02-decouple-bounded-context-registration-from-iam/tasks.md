## 1. Framework contract (core-back)

- [x] 1.1 Write the failing spec `packages/core-back/src/domain/<placement>/bounded-context-declaration.spec.ts`. It asserts that `new BoundedContextDeclaration(bcs, perms)` exposes both lists by reference as readonly properties, and that the class is exported from the package root. Verify it fails with `pnpm --filter @aurorajs.dev/core-back test`.
- [x] 1.2 Implement `BoundedContextDeclaration` (design D1), using `SeederBoundedContext`/`SeederPermission`. Its doc comment states the D6 boundary (hand data → declaration; need an answer → port) and the two-copies `instanceof` caveat. Export it through the domain barrels. Verify 1.1 passes, `pnpm --filter @aurorajs.dev/core-back build` succeeds, and `pnpm test:boundary` stays green.
- [x] 1.3 Bump `packages/core-back/package.json` to the next MINOR (4.5.0). Raise the floor in `scripts/packager/backend/application.mjs` (`editPackageJson`) to `^4.5.0`, with a comment entry naming this change. Verify `pnpm test:packager` passes.

## 2. IAM collector (TDD)

- [x] 2.1 Write the failing spec `backend/src/@app/iam/shared/services/iam-bounded-context-declaration-collector.service.spec.ts`, covering D7 cases (a)–(d). Mock `DiscoveryService.getProviders()` with literal wrappers. Assert the exact `repositoryOptions` (`conflictTarget: ['root']`, `conflictUpdateFields: ['name','sort','isActive']`; `conflictTarget: ['name']`, `conflictUpdateFields: ['boundedContextId']`). Use a deferred promise to prove the permission write starts only after the BC write resolves. Verify each case fails with `pnpm --filter aurora-back test -- iam-bounded-context-declaration-collector`.
- [x] 2.2 Implement `IamBoundedContextDeclarationCollector` (design D2). Add `shared/services/index.ts`, and re-export it from `@app/iam/shared/index.ts` (both barrels). Register it as a provider of `IamModule`, not exported, and add `DiscoveryModule` to `IamModule.imports`. Verify 2.1 passes.
- [x] 2.3 Rewrite the header comment of `backend/src/@api/iam/iam-bootstrap.seeder.ts` and the `seedPermissionRoles` doc comment to describe the collector. Remove the `void`/IamSeeder/OAuthSeeder explanation, and state the measured guarantee and the absence of one (design D2). Verify by reading the file: there is no reference to `IamSeeder`, `OAuthSeeder` or fire-and-forget.

## 3. Bounded contexts declare; IAM seeder ports removed (backend)

- [x] 3.1 In each of the 17 BC modules, replace the seeder provider with `{ provide: BoundedContextDeclaration, useValue: new BoundedContextDeclaration(boundedContexts, permissions) }`, built from `@app/<bc>/<bc>.seed.js`. The 17 are automation, business-partner-portal, common, dashboard, fiscal, fixture, hub, iam, northwind, o-auth, partner, production-planning, queue-manager, reporting, sap-integration, storage-account and tools. Keep the provider of each of the 4 remaining seeders. Verify with a grep: every one of the 17 `*.module.ts` names `BoundedContextDeclaration` exactly once.
- [x] 3.2 Delete the 13 single-purpose seeders: `backend/src/@api/{automation,common,dashboard,fiscal,fixture,hub,iam,northwind,partner,queue-manager,sap-integration,storage-account,tools}/<bc>.seeder.ts`. Verify they are absent, and that `rg "Seeder\b" backend/src/@api/*/*.module.ts` lists only the remaining seeders (bootstrap seeders, catalog seeders, `HubPerAppPermissionSeeder` and the 4 trimmed ones).
- [x] 3.3 Trim the 4 mixed seeders to the content in the design D3 table. Remove both IAM injections, both IAM `seedAll` calls and the `@aurora-catalyst-generated` header. Keep the `// ignored file` marker and the `#region` blocks. Verify `rg "@bridges/iam" backend/src/@api/{business-partner-portal,o-auth,production-planning,reporting}` is empty.
- [x] 3.4 Remove the seeder ports, tokens and adapters from `backend/src/@bridges/iam/bounded-context/` and `backend/src/@bridges/iam/permission/`, together with their sub-barrel lines. Remove `IamBoundedContextSeederAdapter`/`IamPermissionSeederAdapter` from `IamModule` (providers and exports). Remove `@bridges/providers/iam-{bounded-context,permission}-seeder.bridge.ts` and their `@bridges/providers/index.ts` lines. Remove the two bridges and the two tokens from `bridges.module.ts`. Update the doc comments that cite the removed ports: the writer ports, `tools-key-value-seeder.{port,adapter}.ts`, `tools-custom-field-entity-registrar.adapter.ts` and `storage-account-file-manager.adapter.ts`. Verify `rg "IAM_BOUNDED_CONTEXT_SEEDER|IAM_PERMISSION_SEEDER|IamBoundedContextSeeder|IamPermissionSeeder|iamBoundedContextSeederBridge|iamPermissionSeederBridge" backend/` is empty.
- [x] 3.5 Verify the backend: `pnpm --filter aurora-back build`, `pnpm --filter aurora-back test`, `pnpm back:lint` (HR-BRIDGES-002 boundaries) and `pnpm hr:lint-barrels` all pass. Evidence: build exit 0; 2878 tests pass; `back:lint` has no boundaries error, and its 59 `no-unused-vars` errors sit in 21 files outside this diff (pre-existing); `hr:lint-barrels` has 0 blocking hits (4 informational HR-BARRELS-004 hits in the collector, forced by the import cycle documented in its doc comment).

## 4. Generator template (CLI)

- [x] 4.1 Update the failing expectations first. Rewrite `packages/cli/test/generator/handlers/__fixtures__/excluded-create-baseline/{view-mode,dialog-mode}/src/@api/iam/iam.module.ts.golden` to the declaration shape, delete both `iam.seeder.ts.golden`, and add a module-template render test for `tools` (spec scenario "The module template provides the declaration"). Retarget the seeder-template part of `test/codegen/backend/seeder-dedup-by-natural-key.test.ts`: keep its `seed.ts` deterministic-id assertions and drop the assertions on the removed seeder template. Update the `IamSeeder` fixture text in `test/generator/engine/code-writer/code-writer-drizzle-anchor.test.ts` if it asserts on it. Verify the new and updated tests fail with `pnpm cli:test`.
- [x] 4.2 Edit `packages/cli/src/templates/codegen/backend/@api/__bounded_context_name__.module.ts.eta` (lines 7 and 15) to emit the declaration imports and provider, following eta-templating whitespace rules. Delete `__bounded_context_name__.seeder.ts.eta`. Verify 4.1 passes and that generating a new BC writes no `<bc>.seeder.ts`.

## 5. `catalyst add <package>`, single catalog, and the tools package (CLI)

- [x] 5.1 Write failing tests for the command and the catalog (design D11):
  - **Command parsing** (`test/commands/add` or the existing command-test location): `catalyst add tools` installs with no prompt; `catalyst add` with no argument prompts once from `PACKAGES`; `catalyst add back`, `catalyst add front` and `catalyst add nope` fail before any copy and list the valid packages; there is no `scope` argument.
  - **Catalog** (`domain/config.ts`): `PACKAGES` equals the four-entry table of the spec, each with a required, non-empty `halves` (`authorization-code` `['back']`; `identity`, `queue-manager` and `tools` `['back','front']`). `identity.members` is `['iam','o-auth','tools']`. There is no `iam`/`o-auth` entry. `BACK_PACKAGES` and `FRONT_PACKAGES` are no longer exported.
  - **Dispatch** (`addPackage`):
    - every declared workspace is validated before any copy, so a missing `frontend/src` leaves `backend/` untouched;
    - the backend half finishes before any frontend copy;
    - a throwing backend installer prevents the frontend half;
    - a `['back']` entry never reads `frontend/`, even when `templates/frontend/packages/<folder>` exists;
    - `identity` copies six trees and runs the backend then the frontend installer once each;
    - `tools` copies both halves;
    - `--force` and `--verbose` reach both halves.

  Verify they fail with `pnpm cli:test`.
- [x] 5.2 Implement the command and dispatch:
  - in `packages/cli/src/commands/add/index.ts`, replace the `scope` argument with an optional `package` positional, keep `--force`/`--verbose`, and prompt from `PACKAGES` only when the package is omitted;
  - in `domain/config.ts`, replace `BACK_PACKAGES`/`FRONT_PACKAGES` with `PACKAGES`, and add `PackageHalf` and the required `halves` field;
  - add `addPackage`, which validates the workspaces, then runs the back half, then the front half;
  - turn `addBackPackage`/`addFrontPackage` into half-runners that receive the definition, and move their root guards into the up-front validation;
  - change their error texts to "Run "catalyst add" from the monorepo root".

  Verify 5.1 passes.
- [x] 5.3 Delete the unreachable `packages/cli/src/generator/packages/installers/ms-entra-id.ts`. Verify `rg "ms-entra-id" packages/cli/src/generator packages/cli/test` is empty and `pnpm cli:build` succeeds.
- [x] 5.4 Write failing tests in `packages/cli/test/generator/packages/`:
  - `wireBridgesModule` emits no seeder import, bridge or token, and imports `IAM_CLIENT_READER` from `@bridges/iam/client/index.js` (`package-helpers.bridges.test.ts`).
  - The additive barrel helper keeps existing lines and adds only the missing ones; identity after tools keeps the tools lines (`package-helpers.barrel.test.ts`).
  - `wireToolsBackend` wires `ToolsModule`, the four bridges, the four tokens from the module barrels, the providers barrel and both Drizzle aggregators (seven field-schema entries), and is idempotent on a second run.
  - `back-handler-meta-package.test.ts` and `front-handler-meta-package.test.ts`: each half of `identity` copies three members (`iam`, `o-auth`, `tools`).

  Verify they fail with `pnpm cli:test`.
- [x] 5.5 Implement in `packages/cli/src/generator/packages/package-helpers.ts`:
  - remove the seeder entries from `wireBridgesModule` and fix the `IAM_CLIENT_READER` specifier;
  - replace `authBridgesProvidersBarrel` with the additive `ensureBridgesProvidersExports`;
  - add `wireToolsBackend`;
  - narrow `registerModuleInFieldSchemaRegistry`'s parameter to the four fields it reads;
  - add a `codeWriterFor` factory to the back-installer context (`back.handler.ts`, `package-installer.ts`), mirroring the frontend one.

  Verify the 5.4 helper tests pass.
- [x] 5.6 Rewrite `packages/cli/src/generator/packages/installers/tools.ts` to call `wireToolsBackend`, format the touched files, and run `runGraphqlTypes` last. Make `installers/identity.ts` call `ensureBridgesProvidersExports` for its three files and `wireToolsBackend`, before formatting and typings. Verify 5.4 passes in full.
- [x] 5.7 Write failing tests for the shared `wireToolsFrontend` (in the style of `front-package-helpers.swap.test.ts`). It must produce the `tools` route, the `toolsNavigation` and `toolsIcons` spreads, and the `CustomFieldCatalogService` → `CustomFieldCatalogToolsAdapter` binding in `aurora.provider.ts`, each exactly once after two runs. Cover both callers: the frontend `tools` installer alone, the frontend `identity` installer alone, and `tools` then `identity`. Verify they fail with `pnpm cli:test`.
- [x] 5.8 Implement `wireToolsFrontend`, with an idempotent binding helper, in `front-package-helpers.ts`. Add `packages/cli/src/generator/packages/installers/front/tools.ts`, which calls it and formats the touched files. Make `installers/front/identity.ts` call it after the `iam`/`o-auth` loop and the adapter swap, before its format pass. Update the frontend identity installer's doc comment and post-install banner to mention `tools`. Verify 5.7 passes.
- [x] 5.9 Regenerate `packages/cli/docs/add.md` with `oclif readme --multi` (run inside `packages/cli`, as its `prepack` does). Add a `**BREAKING CHANGE**` entry under `## [Unreleased]` in `packages/cli/CHANGELOG.md` covering the following, and naming the migration (`catalyst add back`/`front` → `catalyst add <package>`):
  - `catalyst add back|front` replaced by `catalyst add [PACKAGE]`;
  - one catalog, with every declared half installed;
  - the `tools` package;
  - identity installing `tools`;
  - the generator no longer emitting `<bc>.seeder.ts`;
  - `ms-entra-id.ts` removed.

  Verify `docs/add.md` shows `catalyst add [PACKAGE]` with no `SCOPE`, and that the entry exists. The release itself is a MAJOR through `pnpm release:cli`, after T-176 lifts its publish warning (see 10.3).

## 6. Packager and mirrors

- [x] 6.1 Add `scripts/packager/backend/tools.mjs` (shape of `iam.mjs`; file list in design D4) and `scripts/packager/frontend/tools.mjs` (shape of `queue-manager.mjs`). Remove the two seeder-bridge copy lines from `scripts/packager/backend/iam.mjs`. Remove `iamBoundedContextSeederBridge`, `iamPermissionSeederBridge`, `IAM_BOUNDED_CONTEXT_SEEDER` and `IAM_PERMISSION_SEEDER` from `cleanBridgesModule()` in `scripts/packager/backend/application.mjs`. Verify `node scripts/packager/publish.mjs --dry-run` lists both `tools.mjs` scripts.
- [x] 6.2 Run `node scripts/packager/publish.mjs`. Verify that:
  - `packages/cli/src/templates/{backend,frontend}/packages/tools/` exist;
  - the `iam`, `o-auth`, `hub` and `queue-manager` mirrors carry no IAM seeder file or reference (`rg "IAM_PERMISSION_SEEDER|\.seeder\.ts" packages/cli/src/templates/backend/packages` lists only the remaining seeders);
  - `rg "@bridges/iam|@app/iam|@api/iam" packages/cli/src/templates/backend/packages/tools` is empty;
  - a second `publish.mjs` run leaves `git status --porcelain packages/cli/src/templates` unchanged;
  - `pnpm test:packager` passes.

## 7. Skills and documentation

- [x] 7.1 Add the "Declaration and collector vs port" section to `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` (design D6). Replace the `IIamBoundedContextSeeder` write-port example and the seeder mentions in "Naming conventions" and in the zero-leak history paragraph with live examples (`TOOLS_KEY_VALUE_SEEDER`, `IAM_*_WRITER`). In `backend/.claude/skills/catalyst-tools/SKILL.md`, replace the "same pattern as the IAM seeder ports" sentence. Also replace the statement that an application installing `tools` "must add the binding by hand": `catalyst add tools` (and `catalyst add identity`) now binds `CustomFieldCatalogService`. Verify `rg "IAM_BOUNDED_CONTEXT_SEEDER|IAM_PERMISSION_SEEDER" backend/.claude` is empty.
- [x] 7.2 Regenerate the scaffold copies of both skills (`node scripts/packager/backend/application.mjs`, or `publish.mjs`). Verify `packages/cli/src/templates/backend/application/.claude/skills/{catalyst-cross-bounded-context-ports,catalyst-tools}/SKILL.md` are byte-identical to their sources.
- [x] 7.3 Invoke the `catalyst-update-skill-registry` skill (`.claude/skills/catalyst-update-skill-registry/SKILL.md`). Verify `.claude/skills/REGISTRY.md` is regenerated and shows no drift.

## 8. Spec conformity (fresh context, read-only verifier)

- [x] 8.1 Run a READ-ONLY verifier in fresh context, not the implementer. It walks every requirement and scenario of the seven delta specs under `openspec/changes/decouple-bounded-context-registration-from-iam/specs/` and classifies each one as implemented, partial or missing, with file:line and the covering test as evidence. Send any partial or missing item back to implementation before section 10. Evidence: 0 missing; 4 partial items wait only on the real boot of 9.1 (code and unit tests complete); one stale import path in a package-installer-cli scenario was corrected in the spec.

## 9. Integration verification

- [x] 9.1 Boot the reference backend with IAM against a database whose IAM bounded-context and permission rows were emptied. Verify that after boot every declaring BC (17) and all of its declared permissions exist (`pnpm --filter aurora-back db:query`), and that a second boot leaves the counts unchanged (AC3). Evidence (2026-10-01, scoped to `tools` because the shared dev database holds 52 BC rows that no code declares): deleted the 44 declared `tools` permissions and the `tools` BC (0 BC, 18 orphan `tools.%` rows left); first boot of the branch recreated 1 BC and the 44 permissions with the seed ids (`tools.access` = 66609fd9…, BC = 350811ee…); second boot left 1 BC, 62 `tools.%` and 793 permissions unchanged.
- [x] 9.2 Verify reworded AC1 (design D9). In a temp directory, assemble `catalyst new` + `catalyst add tools` (non-interactive), with no identity, using the built CLI (`pnpm cli:build`, then `node packages/cli/bin/run.js …`). Run `nest build`. Verify that:
  - no error originates from a `tools` file, from `@bridges/providers`, or from the `tools` entries of `bridges.module.ts` and the Drizzle aggregators;
  - `catalyst add tools` adds no error over a bare `catalyst new`, and no error comes from the removed `IAM_*_SEEDER` ports.

  Record the remaining scaffold errors as T-176's (full compile) and the boot as T-225's.
  Evidence: bare `new` 237 errors, `new` + `add tools` 220; 0 errors introduced by `add tools` (sets compared by file, code and message); 0 errors in class (a); the 4 `IAM_TENANT_WRITER`/`IAM_ACCOUNT_PROVISIONER` bridge errors in `bridges.module.ts` are identical in the bare baseline and belong to T-176. The temp app linked core-back locally because 4.5.0 is not yet on npm.
- [x] 9.3 Verify AC2 with a grep: `rg "@bridges/iam" backend/src/@api/*/*.seeder.ts packages/cli/src/templates/codegen` returns only the hand-written `hub/hub-per-app-permission.seeder.ts`, which registers other applications' permissions through the `IAM_*_WRITER` ports (out of scope by design D3); no generated seeder and no codegen template matches. Verify AC4 by the `tools` entry of `PACKAGES` with `halves: ['back','front']`, both `tools` mirrors, and the 9.2 assembly having installed both halves with one `catalyst add tools`. Evidence: `PACKAGES` tools entry has `halves: ['back','front']`; both mirrors exist; one non-interactive `catalyst add tools` created the backend and frontend trees with no iam/o-auth tree.

## 10. Quality gates (fresh context, not the implementer)

- [x] 10.1 Run `/security-review` over the change's diff (permission-registration wiring in `iam/`). Confirm the D8 points and fix confirmed findings before 10.2. Evidence: run over `80e00cc73..HEAD` (the branch's own commits): no findings; the four D8 points confirmed (static declarations only, no request path to the collector, `roleIds: []` everywhere, no unauthenticated write path); an unregistered permission fails closed in `AuthorizationPermissionsGuard`; `catalyst add` accepts only the catalog's fixed `packageFolder` values.
- [x] 10.2 Run `judgment-day`: two blind judges, the orchestrator verifies every severe finding, fix, one scoped re-judge. Add `/code-review high`, because the diff touches `packages/`. The judges also check test quality: each new test must fail if the logic it covers breaks. Evidence: judgment-day round 1 with two blind judges (both `paths-injected`/`completed`) over the branch diff after integrating origin/main: 0 verified CRITICAL/BLOCKER, 0 real WARNING attributable to the change; two text fixes (tools wiring scenario wording, stale hub e2e comment) in ef7102a41; JUDGMENT: APPROVED. `/code-review high`: 10 findings, 1 verified (the skip notice advised `--force` without warning that it overwrites customised files) fixed test-first in f2821af31; the barrel-cycle finding refuted by loading `dist` from four entry points (0 undefined providers in HubModule/IamModule, collector metadata resolved); the rest are assigned to T-176 or have no incident behind them.
- [ ] 10.3 Tick every T-234 acceptance criterion with its evidence before opening the PR. Release core-back (`pnpm release:core-back`, MINOR) before any CLI release that ships the new floor. The CLI release that ships this change is a MAJOR (`pnpm release:cli`, 2.0.0 → 3.0.0, breaking `add` surface), published only after T-176 lifts the warning in `scripts/release-cli.ts`.
