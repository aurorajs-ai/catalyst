## 1. Manifest schema and generic packager (no command behavior changes)

- [x] 1.1 Write failing tests for manifest validation (unknown field, unpinned dependency, unknown package in `requires`, `requires` cycle); verify they fail with `pnpm cli:test` scoped to the new test file
- [x] 1.2 Implement the manifest schema and validator in `packages/cli` until 1.1 passes; verify with the scoped `pnpm cli:test`
- [x] 1.3 Write a manifest with copy paths, `requires` and pinned npm dependencies for each of the thirteen catalog packages under `cliter/packages/<package>.yaml` (`identity` copies `iam` + `o-auth`, `requires: [tools]`); verify every manifest passes the validator in a test that loads them all
- [x] 1.4 Make every reader that iterates `cliter/*` as bounded contexts skip `cliter/packages/`: start with `packages/cli/src/generator/domain/cross-bc-relations-discovery.ts:52` (failing test first: a `cliter/packages/` folder yields no candidate), then find the rest (`br:generate`, `hr:generate`, `sheets --all`, packager sidecars, any other `readdirSync` of `cliter`) and fix each one that does not skip it; verify with `pnpm cli:test` and an unchanged `pnpm br:generate && pnpm br:validate` index
- [x] 1.5 Write failing `node --test` tests for the generic packager pipeline: declared paths published, undeclared paths not published, manifest copied into the package, and a manifest declaring a path inside another bounded context's subtree (`@api/<other>`, `@app/<other>`, `@bridges/<other>`, `public/i18n/<other>`, frontend `apps/<other>`) rejected with the manifest and path named while shared zones (`@config`, `assets`, migrations/procedures dirs) are accepted; verify they fail with `pnpm test:packager`
- [x] 1.6 Implement the generic packager in `scripts/packager/` reading the manifests until 1.5 passes; verify with `pnpm test:packager`
- [x] 1.7 Replace the per-package `backend/<pkg>.mjs` and `frontend/<pkg>.mjs` scripts with the generic pipeline in `publish.mjs`, one package at a time, except `identity`, which keeps its `iam` and `o-auth` publisher scripts until the switch (task 5.12); after each, run the packager and verify `git status --porcelain packages/cli/src/templates` shows only the added manifest, and the package's existing `*-package.test.mjs` stays green
- [x] 1.8 With the `iam` migration, delete the package use of `prunePackageOfUndistributedBoundedContexts` (and the function if nothing else calls it) with no replacement, leaving the scaffold pruning of `application.mjs` untouched; verify the published `iam` tree is unchanged and `pnpm test:packager` passes

## 2. Composition generators (tested library, not wired)

- [x] 2.1 Write failing byte-exact tests for the backend composition generators (module wiring, `aurora-drizzle-schema.ts` with `crossBcRelations` per HR-BRIDGES-003 E2, `aurora-field-schemas.ts`, `bridges.module.ts`, `@bridges/providers/index.ts`, queue barrel) from the D13 manifest fields, for the empty set and a two-package set; verify they fail with scoped `pnpm cli:test`
- [x] 2.2 Implement the backend generators (header `@aurora-catalyst-generated`, barrel imports per HR-BARRELS-002, imports of `projectModules`, `projectDrizzleSchema`, `projectDrizzleRelations`, `projectFieldSchemas` and `projectBridges` from `backend/src/project.composition.ts` per D14, no developer counterpart for the two barrels) and the D13 validator cross-checks until 2.1 passes
- [ ] 2.3 Write failing byte-exact tests for the frontend composition generators (`routes.ts`, `navigation-data.ts` with icons, `aurora-widget.providers.ts`, provider bindings in `aurora.provider.ts` per HR-PORTS-001, deciding here the single frontend developer-owned composition file (D14), which also holds the project's `swapCurrentAccountAdapter`-style bindings) for the empty set and a two-package set; verify they fail
- [ ] 2.4 Implement the frontend generators until 2.3 passes
- [ ] 2.5 Write failing tests for `package.json` rendering (scaffold dependencies plus the union of manifest dependencies, deterministic order) and implement it until they pass
- [ ] 2.6 Write a failing determinism test (same set rendered twice is byte-identical) and make it pass

## 3. Complete each manifest with its composition, one package at a time (parity)

- [ ] 3.1 Build a parity harness test: install a package set on a fresh scaffold with the current imperative installers, render the same set with the generators, and compare the effective composition entry by entry; verify it runs for the empty set with `pnpm cli:test`
- [ ] 3.2 `tools`: add modules, aggregates, bridges, routes, navigation, bindings (`CustomFieldCatalogService`) to its manifest; classify its banner hints into `env` or its manual chapter (D15); verify parity for `{tools}`
- [ ] 3.3 `identity`: add modules, aggregates, relations, bridges, routes, navigation, the current-account binding and env keys (`OAUTH_STRATEGY`); classify its banner hints into `env` or its manual chapter (D15); verify parity for `{identity, tools}` except the authentication files, covered in 5.x
- [ ] 3.4 `queue-manager`: add modules, aggregate, queue barrel entry and pinned BullMQ dependencies; measure its `requires` from its imports; classify its banner hints into `env` or its manual chapter (D15); verify parity for `{queue-manager}`
- [ ] 3.5 `dashboard`, `reporting`, `production-planning`: complete each manifest (widgets, aggregates, relations, production-planning SQL inside its copy paths per D5 channel 3); classify its banner hints into `env` or its manual chapter (D15); verify parity for each with `identity`
- [ ] 3.6 `common`, `storage-account`, `automation`, `fiscal`, `sap-integration`, `business-partner-portal`: complete each manifest, replacing the hand-copied `AGGREGATES`/`CROSS_BC_RELATIONS`; classify its banner hints into `env` or its manual chapter (D15); verify parity for the full supplier-portal set
- [ ] 3.7 `authorization-code`: decide the mapping of `addToSharedModule` (HttpModule) case by case (D7), record it in `design.md`, measure its `requires`; classify its banner hints into `env` or its manual chapter (D15); verify parity for `{authorization-code}` plus its requirements
- [ ] 3.8 `business-partner-portal` invoice-number SQL: decide its channel case by case (D7), record it in `design.md`, and rewrite the "ship its invoice-number SQL" requirement in the `package-installer-cli` delta if its wording changes; classify its banner hints into `env` or its manual chapter (D15); verify `openspec validate standardize-bc-packaging-and-install`

## 4. Project lockfile

- [ ] 4.1 Write failing tests for lockfile read/write (package names, CLI version, stable formatting) and for `catalyst new` committing an empty lockfile on `aurora/scaffold`; verify they fail
- [ ] 4.2 Implement the lockfile module and add it to the scaffold render of `catalyst new` until 4.1 passes; verify `bootstrap-scaffold-repository.test.ts` and `render-scaffold.test.ts` stay green

## 5. Switch: scaffold composition, authentication point and vendor-branch install

- [ ] 5.12 (runs first in this phase) Publish `identity` through the manifest pipeline as `packages/identity`, delete the `iam` and `o-auth` publisher scripts, and make `catalyst add identity` read that single tree; verify parity of the copied files
- [ ] 5.1 Write failing tests for the authentication composition point: with `identity` the generated file selects JWT + permissions guards and no local defaults; without it, the disabled guards and the anonymous/null defaults; `authentication.module.ts` imports only `PassportModule` (HR-MODGRAPH-001); verify they fail
- [ ] 5.2 Add the generated `@config/authentication/` composition file to the scaffold and make `auth.decorator.ts` and `authentication.module.ts` read from it, until 5.1 passes; verify a fresh scaffold with no package boots its `app.e2e` probe and a project with `identity` rejects an unauthenticated `@Auth` request with 401
- [ ] 5.3 Add the single developer-owned composition file per stack to the scaffold (`backend/src/project.composition.ts` exporting empty `projectModules`, `projectDrizzleSchema`, `projectDrizzleRelations`, `projectFieldSchemas`, `projectBridges`, and the frontend file decided in 2.3), each with a header comment stating what belongs there; verify the scaffold renders and the generated files import them
- [ ] 5.14 (runs after 5.3, before 5.4) Write failing tests, then make `catalyst generate` register project modules, aggregates/field schemas and Drizzle schema/relations in `project.composition.ts` instead of `app.module.ts`, `aurora-drizzle-schema.ts` and `aurora-field-schemas.ts` (`back.handler.ts:909-912`, `code-writer.ts:387,537,558`), and the frontend equivalents (navigation, routes) in the frontend counterpart; verify generating a module on a fresh scaffold leaves every `@aurora-catalyst-generated` composition file unchanged
- [ ] 5.4 Replace the scaffold's hand-written composition files with the generators' empty-set output; verify `pnpm test:packager` drift checks and the scaffold build verification pass
- [ ] 5.5 Write failing tests for `requires` resolution and plan printing in `catalyst add` (transitive, already-installed skipped, unknown package and cycle fail before any git write); verify they fail
- [ ] 5.6 Write failing integration tests on temporary git repositories for `catalyst add` through the vendor branch: add merges, re-add is a no-op, developer edit survives, conflict stops with files listed, version mismatch refuses naming `catalyst upgrade`; verify they fail
- [ ] 5.7 Implement the render pipeline (scaffold, package trees, composition, lockfile, sidecars) and wire `catalyst add` to `commitScaffold`/`mergeScaffold`, removing `--force` (BREAKING; help text names `git checkout aurora/scaffold -- <path>` to restore a pristine file and `git merge --abort` / `git reset --hard ORIG_HEAD` to undo), until 5.5 and 5.6 pass
- [ ] 5.8 Write failing tests for `catalyst upgrade` rendering the locked packages and refusing without a lockfile; implement until they pass; verify `upgrade.handler.test.ts` stays green
- [ ] 5.9 Write failing tests for the post-merge steps (dependency install, `.env` keys written only when absent, GraphQL types, business-rules index, `db:generate` banner per changed package, nothing run after a conflict); implement until they pass
- [ ] 5.10 Delete every catalog installer under `generator/packages/installers/` and `installers/front/`, the `members` field, the skip-existing package copy and the helpers left without callers; verify `pnpm cli:test` and `pnpm --dir packages/cli lint` pass
- [ ] 5.13 (after 5.7) Make `hub` an installable package: write `cliter/packages/hub.yaml` with its copy paths (from `scripts/packager/{backend,frontend}/hub.mjs`), its `requires` measured from its imports, and its composition; publish it through the manifest pipeline and delete both `hub.mjs` scripts (published files unchanged except the added `package.yaml`); add `hub` to the `PACKAGES` catalog; verify `catalyst add hub` on a fresh scaffold merges, and the backend and frontend build
- [ ] 5.11 Update the `catalyst upgrade` and `catalyst add` command help texts to describe the package lockfile and the vendor branch; verify with `./bin/dev.js add --help` and `./bin/dev.js upgrade --help` after `pnpm cli:build`

## 6. Adoption of installed projects (manual, documented)

- [ ] 6.1 Write the adoption guide in the CLI `README.md`: empty-lockfile path (`iag7-business-partner-portal`) and the `-s ours` path, with the warning that the base must be rendered with the CLI version that installed the packages, and the check of an empty diff on package trees before the `-s ours` merge
- [ ] 6.2 Adopt `iag7-business-partner-portal`: commit an empty `aurora.lock.yaml`, run `catalyst upgrade`, resolve conflicts; verify the backend and frontend build
- [ ] 6.3 Adopt `tradichem-pp-aurora`: render base with CLI 2.1.0 + `identity`, `production-planning`, `reporting` on `aurora/scaffold`, `git merge -s ours`, commit the lockfile, run `catalyst upgrade`, move custom wiring into `project.composition.ts`; verify the backend boots and the frontend builds
- [ ] 6.4 In `tradichem-pp-aurora`, move its custom-module registrations from the composition files to `project.composition.ts`; verify the backend boots and the frontend builds

## 7. Documentation and skills

- [ ] 7.1 Add `README.md` beside the manifest schema in `packages/cli/` (what belongs in a manifest, what does not, no hooks) and a packager `scripts/packager/README.md` pointing to it; verify both are linked from the `catalyst-cli` skill
- [ ] 7.2 Update `packages/cli/CLAUDE.md` with the present state (manifest, lockfile, vendor-branch install, generated composition files vs the developer-owned `project.composition.ts`); verify no past-tense migration prose
- [ ] 7.3 Update `.claude/skills/catalyst-cli/SKILL.md` and run the `catalyst-update-skill-registry` skill; verify `REGISTRY.md` regenerated

## 8. Verification gates

- [ ] 8.1 SPEC CONFORMITY (fresh context, read-only verifier, not the implementer): walk every requirement and scenario of the four delta specs, classify each as implemented, partial or missing with file:line and covering test; send any partial or missing item back to implementation before 8.2
- [ ] 8.2 Security review (fresh context, not the implementer): `/security-review` over the change's diff, focused on the authentication composition point, `@Auth` guard selection and `.env` writes; fix confirmed findings before 8.3
- [ ] 8.3 Final verification (fresh context, not the implementer): `judgment-day` with two blind judges, orchestrator-verified findings, one scoped re-judge, plus `/code-review high` because the diff touches `packages/`; tests judged for whether they fail when the covered logic breaks
