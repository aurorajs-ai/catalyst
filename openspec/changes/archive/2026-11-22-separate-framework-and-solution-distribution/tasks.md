# Tasks

TDD is active for every task that writes CLI or packager code: write the failing test, see it fail,
then implement. Runners: `pnpm --dir packages/cli exec mocha --forbid-only "<test file>"` (scoped),
`pnpm --dir packages/cli test` (whole CLI suite, lint included), `node --test <file>` and
`pnpm test:packager` (packager), `pnpm test:release-helpers` (release chain). Run
`pnpm --dir packages/cli install` once per worktree first (`packages/cli` is not a workspace member).

## 1. Port catalyst-only production-planning content to Tradichem (before any removal)

- [x] 1.1 Measure what catalyst holds that Tradichem lacks: `diff -rq` between catalyst and `/Users/carlos/Projects/aurora/projects/tradichem-production-planning` for every copy path of `blueprint/packages/production-planning.yaml`, `blueprint/production-planning/` and the `production-planning` navigation i18n keys; record the list in the T-414 task notes. Baseline 2026-11-19: code identical; four `business-rules/*.md` differ; ten `*.module.yaml` and `.locks/` missing in Tradichem.
- [x] 1.2 Open a pull request in Tradichem's repository that adds every item of 1.1 (catalyst's version of the four rule files, the ten `*.module.yaml`, `.locks/`); verify a second `diff -rq` shows no catalyst-only file, and record the pull request link in T-414. Group 8 does not start until it is merged.

## 2. Manifest contract: `kind` and `repository`

- [x] 2.1 Write failing tests in `packages/cli/test/generator/domain/package-manifest.test.ts` for the scenarios of "Each manifest SHALL declare its kind" (missing `kind`, unknown value, `framework-solution` without `repository`, `framework` with `repository`) and for "No framework package requires a framework solution"; see them fail.
- [x] 2.2 Implement `kind` and `repository` in `packages/cli/src/generator/domain/package-manifest.ts` (`MANIFEST_FIELDS`, `readManifest`, the `PackageManifest` type, the set-level direction check in `parsePackageManifests`); give every manifest-building test helper a `kind: framework` default; verify 2.1 passes and `pnpm --dir packages/cli test` is green.
- [x] 2.3 Add `kind` to all 14 manifests of `blueprint/packages/` (`business-partner-portal`: `kind: framework-solution` plus `repository`, a placeholder URL until Open Question 1 is answered, noted in the T-414 task); verify `node scripts/packager/publish.mjs --dry-run` and the `composition-determinism` test pass.
- [x] 2.4 Document `kind`, `repository` and the two-question classification rule in `packages/cli/src/generator/domain/README.md` (field table, "Adding a package" steps), defining the package kinds so they do not clash with the "solution" of `framework-solution-boundary`; verify the README names every field the validator accepts.

## 3. Packager routing and the solution tree

- [x] 3.1 Write failing tests in `scripts/packager/lib/package-pipeline.test.mjs`: publishing a `framework-solution` fixture without `solutionRoot` fails naming the manifest and writes nothing under the templates root; with `solutionRoot` it writes `backend/packages/<name>/package.yaml`, the declared paths, both sidecars and the navigation i18n fragment there; see them fail.
- [x] 3.2 Implement the routing in `scripts/packager/lib/package-pipeline.mjs` (`publishPackage` takes `solutionRoot`; a framework solution is never written to `templatesRoot`); verify 3.1 passes.
- [x] 3.3 Remove `business-partner-portal` from `MANIFEST_PACKAGES` (`scripts/packager/publish.mjs`) and from `PACKAGES` (`packages/cli/src/generator/domain/config.ts`); `git rm -r` its mirror under `packages/cli/src/templates/{backend,frontend}/packages/`, `templates/backend/{business-rules,manual}/business-partner-portal` and `templates/frontend/navigation-i18n/business-partner-portal`; verify `package-manifest-catalog.test.ts` passes and `node scripts/packager/publish.mjs` leaves `git status --porcelain packages/cli/src/templates` empty after the commit.
- [x] 3.4 Point `scripts/packager/business-partner-portal-package.test.mjs`, the `business-partner-portal` entries of `business-rules-sidecar-mirror.test.mjs` and `manual-sidecar-mirror.test.mjs`, and the supplier-portal overlay of `scripts/packager/backend/application-template-imports.test.mjs` at a tree published by `publishPackage({ solutionRoot: <temp dir> })` instead of the mirror; add to `iag7-exclusion.test.mjs` the same checks over that tree; verify `pnpm test:packager` is green and each test fails if the corresponding file is removed from the published tree.
- [x] 3.5 Document the routing by `kind` and the solution tree layout in `scripts/packager/README.md` ("What runs, in order" and "How a package is published"); verify the README names `solutionRoot` and states that a framework solution never reaches the mirror.

## 4. Lockfile contract: `source` entries

- [x] 4.1 Write failing tests in `packages/cli/test/generator/domain/project-lockfile.test.ts` for the scenarios of "The lockfile SHALL declare the source of a package the CLI does not ship" (source entry kept and sorted; mapping without `source`; unknown field); see them fail.
- [x] 4.2 Implement the contract in `packages/cli/src/generator/domain/project-lockfile.ts` (entries `{ name, source? }`, parse and serialize keeping each form) and adapt every caller that reads names (`install-package.handler.ts`, `upgrade.handler.ts`, `package-install-plan.ts`, `bounded-context-ownership.ts`, `render-project.ts`), so a render rewrites the lockfile from the locked entries instead of manifest names; verify 4.1 and `pnpm --dir packages/cli test` pass.

## 5. Fetch, `catalyst add --from` and `catalyst upgrade`

- [x] 5.1 Write failing tests in `packages/cli/test/generator/handlers/render-project.test.ts` for rendering a package whose manifest resolves against a second template root (declared paths, sidecars, navigation i18n read from that root; composition generated for the whole set); see them fail.
- [x] 5.2 Implement per-manifest template roots in `render-project.ts` and add a loader in `package-manifest-loader.ts` that validates the CLI manifests and the fetched ones as one set; verify 5.1 passes.
- [x] 5.3 Write failing tests in `packages/cli/test/generator/handlers/install-package.test.ts` and `upgrade-project.test.ts`, using a local bare git repository with a tag as `source`, for every scenario of "`catalyst add --from` SHALL install a package from its repository" and "`catalyst add` and `catalyst upgrade` SHALL fetch every source entry at the CLI version" (fetch at the tag, missing tag, tree without or with extra manifests, name the CLI ships, unreachable source, plain unshipped entry still refused, nothing written on failure); see them fail.
- [x] 5.4 Implement the fetch (shallow clone at tag `cliVersion` into a temporary directory removed in `finally`, URL passed after `--` so it can never be read as a git option) and its use in `install-package.handler.ts` and `upgrade.handler.ts`; verify 5.3 passes.
- [x] 5.5 Write a failing test in `packages/cli/test/commands/add/index.test.ts` for `--from` (requires the package argument; the picker lists only CLI packages), then add the flag and its documentation to the `description` of `packages/cli/src/commands/add/index.ts` and to `upgrade/index.ts` (source entries are fetched at the running version); verify the test passes and `pnpm --dir packages/cli test` is green. Never edit `packages/cli/docs/*.md` by hand: `prepack` regenerates them.

## 6. `catalyst generate` ownership of a framework solution (design.md D9)

- [x] 6.1 Write failing tests in `packages/cli/test/generator/domain/bounded-context-ownership.test.ts` and `render-project.test.ts` for the two new scenarios of "`catalyst generate` SHALL register a bounded context by its owner" (source entry resolved from the project's `blueprint/packages/` without network; catalyst resolving `business-partner-portal` from its source manifest) and for the render writing `blueprint/packages/<name>.yaml` of each source entry; see them fail.
- [x] 6.2 Implement it in `bounded-context-ownership.ts` and `render-project.ts`; verify 6.1 passes and `catalyst generate` run in this worktree (`node packages/cli/bin/run.js generate ...` after `pnpm cli:build`) does not refuse with catalyst's lockfile.

## 7. Release step for framework solutions

- [x] 7.1 Write failing tests in `scripts/release-helpers.test.ts` with fake `run` commands: after a successful `pnpm publish`, each `framework-solution` manifest is cloned from its `repository`, published with `publishPackage({ solutionRoot })`, committed, tagged with the new version and pushed; nothing happens for solutions when the npm publish fails; a failed push throws a message naming the live version, the repository and the commands to finish by hand; see them fail.
- [x] 7.2 Implement the step in `scripts/release-helpers.ts` (`releasePackage`, CLI slug only) and its call from `scripts/release-cli.ts`; verify 7.1 and `pnpm test:release-helpers` pass. Document the step in `scripts/packager/README.md` and in the CI/CD paragraph of `packages/cli/CLAUDE.md`.

## 8. Remove production-planning from catalyst

- [x] 8.1 Delete the `production-planning` source: `backend/src/@api|@app|@bridges/production-planning`, `backend/src/@bridges/providers/production-planning-operator-account-reader.bridge.ts`, `backend/src/database/migrations/0003_create_production_order_header_code_sequence.sql`, the four `production_planning_*` procedure directories, `backend/test/acceptance/production-planning`, `frontend/src/app/domains/admin/apps/production-planning`, `frontend/public/i18n/production-planning` and its keys in `frontend/public/i18n/navigation/*.json`, `blueprint/production-planning/`, `blueprint/packages/production-planning.yaml`; remove it from catalyst's `aurora.lock.yaml`.
- [x] 8.2 Regenerate catalyst's composition files from the remaining manifests (they are generator output) and run `pnpm db:generate --name drop-production-planning` for the table drop; verify `pnpm --filter aurora-back build`, `pnpm --filter aurora-front build` and the backend and frontend scoped tests that referenced it pass.
- [x] 8.3 Remove its packager surface: `production-planning` from `MANIFEST_PACKAGES` and `PACKAGES`, `git rm -r` its mirror (packages, sidecars, navigation i18n), delete `scripts/packager/production-planning-package.test.mjs` and its entries in `business-rules-sidecar-mirror.test.mjs` and `manual-sidecar-mirror.test.mjs`; verify `pnpm test:packager` and `node scripts/packager/publish.mjs` (empty `git status` over the mirror) pass.
- [x] 8.4 Remove the `production-planning` and `business-partner-portal` steps of `.github/workflows/scaffold-build-check.yml` (and its header comment), per the modified "Continuous integration assembles the scaffold and builds it"; verify the workflow file lists only framework packages and still parses (`actionlint` or a YAML parse).
- [x] 8.5 Remove the remaining references found by `rg --hidden -i "production-planning|productionPlanning|production_planning"` outside `openspec/changes/archive/`, `.backlog/`, Drizzle migration history and inline test fixtures (skills such as `catalyst-cli`, `catalyst-schema`, `catalyst-business-rules-guard`, `catalyst-report-creator`, `packages/cli/CLAUDE.md`, `packages/cli/README.md`, `docs/business-rules/*`, `.claude/hooks/architecture-checkpoint.ts`); run `pnpm br:generate`, `pnpm br:validate`, `pnpm hr:validate`, and invoke `.claude/skills/catalyst-update-skill-registry/SKILL.md` for every skill edited; verify the grep shows only the excluded locations.
- [x] 8.6 Add to `.github/workflows/scaffold-build-check.yml` the `business-partner-portal` steps after `sap-integration`: publish the solution with `publishPackage({ solutionRoot })` into `$RUNNER_TEMP`, commit and tag it with the CLI version, bare-clone it, `catalyst add business-partner-portal --from file://<clone>`, then backend build, graph load and frontend build; extend the `paths:` trigger with the manifest and the source paths it declares; update the header comment. Verify `actionlint` and a YAML parse pass, the publish-and-tag part run locally leaves `git ls-remote --tags` showing the CLI version, and `git status --porcelain` of the checkout stays empty.

## 9. Lifecycle and migration documentation (AC #3)

- [x] 9.1 Add to `packages/cli/README.md` a section on solutions: the three package kinds; a solution created with `catalyst new` in its own repository; updated with `catalyst upgrade` through `aurora/scaffold`, the team adapting the solution module on each update; a framework solution installed with `catalyst add <package> --from <repo-url>` and fetched at the tag equal to `cliVersion`; verify every command it names exists in the built CLI's `--help`.
- [x] 9.2 Add to `packages/cli/README.md` the two one-time migrations: "Leave a package the CLI no longer ships" (Tradichem, design.md D11, all six steps) and "Install a framework solution from its repository" for an existing lockfile entry (IAG7, D12); verify each step against the code paths cited in the design.
- [x] 9.3 Update the Packages section of `packages/cli/CLAUDE.md` (lockfile entries, `--from`, ownership) and the Packages table of `.claude/skills/catalyst-cli/SKILL.md` with a pointer to 9.1 and 9.2; invoke `.claude/skills/catalyst-update-skill-registry/SKILL.md`; verify `REGISTRY.md` is regenerated without drift.

## 10. Integration verification

- [x] 10.1 Verify AC #2: `pnpm --dir packages/cli build`, then from `packages/cli` `npm pack --dry-run --ignore-scripts --json`, filtered for `production-planning` and `business-partner-portal`, lists zero paths; paste the command and counts into T-414.
- [x] 10.2 Run `pnpm --dir packages/cli test`, `pnpm test:packager`, `pnpm test:release-helpers` and the drift check (`node scripts/packager/publish.mjs` then `git status --porcelain packages/cli/src/templates`); all green and empty.
- [x] 10.3 SPEC CONFORMITY, in fresh context by a read-only verifier that is not the implementer (Read/Grep/Glob plus Bash for scoped tests, never edits): walk every requirement and scenario of every delta spec of this change and classify each as implemented, partial or missing with evidence (file:line and the covering test); checked boxes do not count as evidence. Any partial or missing item returns to its group before 10.4.
- [x] 10.4 FINAL verification in fresh context, not by the implementer: `judgment-day` (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge) plus `/code-review high`, since the diff touches `packages/`; the judges also check test quality (would each new test fail if its logic broke?) and that the git fetch cannot take an option from the URL.

## Workflow follow-up

- Create the private `business-partner-portal` repository (Open Question 1) and push its first tag with the release that ships this change.
- Migrate IAG7 and Tradichem on their next upgrade, following the README sections of 9.2.
- After archive: no `/business-rules:promote` (no rule declared as changed; record `sin cambios` in T-414); document the archived change with `catalyst-docs-from-spec` of the docs project and record the docs pull request in T-414.
