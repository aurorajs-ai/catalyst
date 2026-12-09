# Design

## Context

See proposal.md (Why). Measured state of the chain this change rewires:

- **One template root.** `renderProject(templatesDir, dest, cliVersion, manifests)`
  (`packages/cli/src/generator/handlers/render-project.ts`) reads every package from fixed locations
  under ONE `templatesDir`: `<half>/packages/<name>/` (declared paths), `backend/business-rules/<bc>/`,
  `backend/manual/<bc>/` (sidecars) and `frontend/navigation-i18n/<name>/`. It then writes the
  composition files, both `package.json` and the lockfile from the whole set. `templatesDir` is
  always `getBaseTemplatesDir()`, the CLI's own `dist/templates`.
- **One catalog.** `loadTemplatePackageManifests(templatesDir)` (`package-manifest-loader.ts`) reads
  `templates/{backend,frontend}/packages/*/package.yaml` and validates them as ONE set with
  `parsePackageManifests` (`package-manifest.ts:1014`): an unknown name in `requires` is an error, so
  a manifest cannot be validated alone. Consumers: `install-package.handler.ts:34`,
  `upgrade.handler.ts:282`, `bounded-context-ownership.ts:69` (`catalyst generate`) and the `add`
  picker.
- **Lockfile contract.** `parseProjectLockfile` (`project-lockfile.ts`) rejects any `packages` entry
  that is not a string; `serializeProjectLockfile` dedupes and sorts names. `renderProject` rewrites it
  from `ordered.map((m) => m.name)` (`render-project.ts:125`), so today a richer entry would be lost
  on the next render.
- **Refusals that become live.** `upgradeProject` refuses a lockfile that locks a package the CLI does
  not ship (`upgrade.handler.ts:283-292`); `resolveInstallPlan` does the same for `add`
  (`package-install-plan.ts:46-52`); `resolvePackageOwnedBoundedContexts` makes `catalyst generate`
  refuse too (`bounded-context-ownership.ts:33-41`). `add` refuses when the running CLI differs from
  `cliVersion` (`install-package.handler.ts:44-48`).
- **Merge semantics.** `mergeScaffold` runs `git merge --no-edit aurora/scaffold`: a clean merge is
  COMMITTED at once and the post-merge steps (`pnpm install`, GraphQL types, `br:generate`) run right
  after it (`upgrade.handler.ts:162-178, 248-256`). A file the rendering removed and the project never
  changed is deleted (`commands/upgrade/index.ts:19`).
- **Packager.** `publishPackage({ name, root, templatesRoot, ... })`
  (`scripts/packager/lib/package-pipeline.mjs:73`) already takes the output root as a parameter and
  writes the same layout `renderProject` reads. `publish.mjs` iterates the hand list
  `MANIFEST_PACKAGES` (14 names, `production-planning` and `business-partner-portal` included). The CLI
  keeps a second hand list, `PACKAGES` (`generator/domain/config.ts:454`), checked against the
  manifests by `package-manifest-catalog.test.ts`.
- **Release chain.** No CI release exists. `pnpm release:cli` (`scripts/release-cli.ts` →
  `releasePackage`, `scripts/release-helpers.ts:403`) runs locally: build, test, bump, `prepack`,
  `pnpm publish` (OTP prompt), then commit, tag `catalyst-cli-vX.Y.Z` and `git push` with the
  releaser's own git credentials. The mirror is not regenerated at release: it is committed on every
  PR under the drift gate (`cli-template-drift-check.yml`, HR-ARTIFACTS-001).
- **Tarball.** `packages/cli/package.json#files` ships `./dist`; `build` copies `src/templates` into
  `dist/`. `npm pack --dry-run --ignore-scripts` without a build lists 34 files and no template;
  plain `npm pack --dry-run` runs `prepack`, which rebuilds `dist/` and rewrites the tracked
  `README.md` and `docs/*.md` (`oclif readme --multi`).
- **The monorepo is a project.** Catalyst's own `aurora.lock.yaml` records `cliVersion: 2.1.0` and all
  14 packages; its composition files are generated from `blueprint/packages/` (the
  `composition-determinism` test reads that directory). It never runs `add`/`upgrade` on itself, but
  `catalyst generate` in catalyst reads that lockfile.
- **Clients.** Tradichem's lockfile (3.1.4) lists `identity`, `production-planning`, `reporting`,
  `tools`; IAG7's (3.1.4) lists ten packages, `business-partner-portal` included.
- **production-planning drift, measured 2026-11-19.** `@api`, `@app`, `@bridges`, the frontend app,
  its i18n and its acceptance tests are byte-identical between catalyst and Tradichem
  (`diff -rq`: 0 lines). `blueprint/production-planning/` differs: the four business-rule files differ
  (catalyst has extra `Implementa` sections), and Tradichem lacks the ten `*.module.yaml` files and
  `.locks/`, because a package never ships its module definitions.

## Goals / Non-Goals

**Goals:**

- A framework solution reaches its projects through its own repository, at the CLI version, without
  the public CLI naming it.
- Validation fails visibly at the source when a manifest or a lockfile entry is incomplete.
- Reuse the existing render pipeline unchanged in shape: one rendering, one merge, one package set.

**Non-Goals:**

- Per-package versions or a compatibility matrix.
- An `eject` command, a solution catalog inside the CLI, a private npm package, a private CLI.
- Making the scaffold-build CI job read a framework solution's private repository: it builds a local
  repository from the packager's output instead.
- Regenerating `business-partner-portal` modules inside IAG7: the package ships no `*.module.yaml`
  today and this change does not add them.

## Decisions

### D1. Classification rule and the `kind` field (architectural artifact: manifest contract)

- **Gap, with evidence.** Nothing in a manifest distinguishes framework from solution, so `publish.mjs`
  mirrors all 14 into the public tarball (803 + 1538 solution files in 3.1.4).
- **Rule.** Written in the `bc-package-manifest` spec and in `packages/cli/src/generator/domain/README.md`:
  question 1 (does a framework package need it, by `requires` or port?) is checkable in files;
  question 2 (sector-independent capability vs complete business process) is the owner's judgement.
  Measured: no framework manifest requires `business-partner-portal`; it requires seven framework
  packages. "Nobody requires it" does not identify a solution (`dashboard`, `hub`, `reporting`,
  `authorization-code` are leaves and framework).
- **Field.** `kind: framework | framework-solution`, mandatory; `repository` mandatory for
  `framework-solution` and rejected on `framework`. Added to `MANIFEST_FIELDS` and read in
  `readManifest` (`package-manifest.ts:905`), so the packager (which imports this validator) and the
  installer share one check. The checkable half of question 1 becomes one more set-level check in
  `parsePackageManifests`: a `framework` manifest whose `requires` names a `framework-solution` fails,
  naming both.
- **Alternatives.** (a) A packager-side list where anything absent defaults to framework: rejected by
  the owner, a forgotten entry silently republishes client code. (b) `PACKAGES` in `config.ts` or
  `MANIFEST_PACKAGES`: both are hand lists already, and neither travels with the manifest. (c) A
  directory split (`blueprint/packages/solutions/`): moves files and still needs `repository` somewhere.
- **Impact.** Every manifest gains a line; every test helper that builds a manifest
  (`package-manifest.test.ts`, `frontend-composition.test.ts`, `package-json-composition.test.ts`,
  `authentication-composition.test.ts`, ...) must add `kind`. The published `package.yaml` carries it
  too; no CLI code reads `kind` or `repository` at install time (the project declares the source, D6).
- **Documented in.** `packages/cli/src/generator/domain/README.md` (field table and the rule),
  pointer from the Packages section of `.claude/skills/catalyst-cli/SKILL.md` and of
  `packages/cli/CLAUDE.md`.

### D2. Packager routing by `kind`

`publishPackage` refuses a `framework-solution` manifest unless the caller passes an explicit
`solutionRoot`, and writes it there with the unchanged layout; it never writes it under
`packages/cli/src/templates`. `MANIFEST_PACKAGES` (`publish.mjs`) and `PACKAGES` (`config.ts`) list
framework packages only. Adding `business-partner-portal` back to `MANIFEST_PACKAGES` therefore fails
the run naming the manifest: the failure is at the source, not a downstream filter.
Alternative rejected: let `publish.mjs` skip solution names silently; a skip hides the mistake.

### D3. A solution repository has the CLI template layout

The packager's output for one framework solution, rooted at the repository, is
`backend/packages/<name>/` (with `package.yaml`), `frontend/packages/<name>/`,
`backend/business-rules/<bc>/`, `backend/manual/<bc>/` and `frontend/navigation-i18n/<name>/`.
That is exactly what `renderProject` reads, so the CLI renders a fetched package with the same code
by resolving each manifest against its own root. This keeps "the code in the project, not in
`node_modules`" (owner's reason to reject option A).

### D4. Version: the tag is `cliVersion`

A solution repository is tagged with the released CLI version, literally (`3.2.0`), at every CLI
release, whether the solution changed or not: `upgrade` fetches the tag equal to the version it
renders, so a missing tag blocks every project that installs the solution. One version for CLI, core
and packages stays the invariant (`bc-package-installation`). Rejected: independent solution versions
(compatibility matrix).

### D5. Release chain: where the solution push goes (architectural artifact: per-solution repositories)

- **Gap.** A framework solution leaves the mirror, so nothing publishes it.
- **Proposal.** `releasePackage` for the CLI gains, after the successful `pnpm publish`, one step per
  `framework-solution` manifest: clone `repository` into a temporary directory, replace its content
  with `publishPackage({ name, solutionRoot })`, commit `chore(release): <version>`, tag `<version>`,
  push branch and tag. It runs after the npm publish, the existing point of no return
  (`release-helpers.ts:479-491`): a failed push leaves a live CLI without the tag, and
  `postPublishFailureMessage` must say so and print the commands that finish the push by hand (the
  clone directory is kept on failure), so the tag can be pushed without a new CLI version. No new
  script or npm entry is added for this.
- **Existing mechanisms considered.** The drift-gated mirror (HR-ARTIFACTS-001) cannot hold a
  private tree inside a public tarball. CI publishing does not exist (`release-cli.ts` header). A git
  submodule in catalyst would make catalyst depend on the solution repository, the wrong direction.
- **Impact.** Every CLI release now writes to N private repositories (N = 1 today). The releaser
  needs push access to them (Open Question 2).
- **Documented in.** `scripts/packager/README.md` (routing and the release step), pointer from
  `packages/cli/CLAUDE.md` (CI/CD paragraph).

### D6. Lockfile contract: the `source` entry (architectural artifact: lockfile contract)

- **Gap.** The project must declare where a package the CLI does not ship comes from; the golden rule
  forbids the CLI inferring it, and the public CLI must name no private URL.
- **Shape.** `packages: (string | { name, source })[]`. Strings are packages the CLI ships. A mapping
  needs exactly `name` and a non-empty `source`. `ProjectLockfile.packages` becomes a list of
  `{ name, source? }`; callers that use names (`includes`, `envPackages`, ownership) read `.name`.
  `serializeProjectLockfile` keeps each entry's form and sorts by name. `renderProject` receives the
  locked entries, not just names, so a render never drops a `source` (today's
  `render-project.ts:125` would).
- **Alternatives.** A catalog of solutions inside the CLI: rejected by the owner (names private
  repositories in a public package). `repository` read from the fetched manifest: circular (the URL is
  needed to fetch it) and the CLI would be inferring.
- **Documented in.** `packages/cli/README.md` (lifecycle section) and the Packages section of
  `packages/cli/CLAUDE.md`; pointer from `.claude/skills/catalyst-cli/SKILL.md`.

### D7. `catalyst add --from` and the fetch (architectural artifact: CLI flag)

- **Flow.** `catalyst add <package> --from <url>` requires the package argument. Before any git write:
  shallow-clone `<url>` at tag `cliVersion` into a temporary directory (`git clone --depth 1 --branch
  <cliVersion>`; git is already required on the PATH, and the developer's own git credentials are
  used), load the manifests found there, require exactly one and named `<package>`, fail if the CLI
  ships that name, and validate the union of CLI manifests and fetched manifests as one set (so
  `requires` resolves against framework packages). The plan, render and merge are then the existing
  ones.
- **Rendering.** The render input becomes a list of `{ manifest, templatesDir }`; framework manifests
  carry the CLI's `templatesDir`, fetched ones carry their clone. `copyDeclaredPaths`, `copySidecars`
  and `mergeNavigationI18n` read from the manifest's own root; composition, `package.json` and the
  lockfile are still generated from the whole set.
- **Existing mechanisms considered.** `catalyst add <package>` alone cannot reach a package the CLI
  does not carry; a manual copy loses the vendor-branch merge.
- **Documented in.** The `add` command description (source of `docs/add.md`) and the lifecycle
  section of `packages/cli/README.md`.

### D8. `catalyst upgrade` and `catalyst add` fetch every `source` entry

Both commands fetch every `source` entry of the lockfile at the CLI version they render with (for
`add`, equal to `cliVersion` by the existing gate; for `upgrade`, the running CLI) before any git
write, then render the union. The plain-name refusal ("no longer ships") stays for string entries.
Temporary clones are removed in `finally`, like the rendering directory.

### D9. `catalyst generate` ownership of a framework solution (architectural artifact: project `blueprint/packages/` manifest copy; approved by the owner 2026-11-19)

- **Gap, with evidence.** `catalyst generate` refuses outright when the lockfile locks a package the
  CLI does not ship (`bounded-context-ownership.ts:33-41`). After this change that hits two projects:
  IAG7 (a `source` entry) and catalyst itself (`business-partner-portal` locked by name, developed in
  source, no longer in the CLI templates). Without this decision `generate` stops working in both.
- **Decision.** Ownership reads the CLI's shipped manifests plus the project's
  `blueprint/packages/*.yaml`. A render writes the manifest of each `source` entry to
  `blueprint/packages/<name>.yaml` of the rendering, so it reaches the project through the merge like any
  package file. Catalyst already has that directory with the source manifest, so both cases resolve
  offline with one rule. A CLI manifest wins on a name clash. A lockfile entry whose manifest is in
  neither place still makes `generate` refuse, naming the package.
- **Mechanisms considered.** (a) Fetch each `source` entry on every `generate`: rejected by the owner,
  it needs network and credentials for a local codegen command and does not solve catalyst, whose
  `business-partner-portal` has no source. (b) Store the manifest inside `aurora.lock.yaml`: would
  turn the lockfile into a manifest store and break its "names and sources only" contract (D6).
  (c) Keep the published `package.yaml` from the copy paths: the render copies declared paths only,
  never the manifest, and a manifest under `backend/` would mix package data into the application
  tree. (d) `blueprint/packages/` is the directory the monorepo already uses for manifests, and every
  reader that iterates `blueprint/*` as bounded contexts already skips it (`bc-package-manifest`).
- **Impact.** Client projects with a framework solution gain one tracked file per solution, written
  only by the render (the developer never edits it; a local edit merges like any package file and is
  overwritten in effect at the next upgrade's delta). Ownership resolution gains a second source of
  manifests. Removing a framework solution later means removing its lockfile entry: the next render
  no longer writes the file and the merge deletes it.
- **Documented in.** The Packages section of `packages/cli/CLAUDE.md` ("Ownership") and the lifecycle
  section of `packages/cli/README.md` (task 9.1), with a pointer from the Packages table of
  `.claude/skills/catalyst-cli/SKILL.md` (task 9.3).

### D10. Removing `production-planning` from catalyst

Deleted: `backend/src/@api|@app|@bridges/production-planning`, its bridge provider, its tools SQL
(`0003_...sql`, four procedure directories), `backend/test/acceptance/production-planning`, the
frontend app and `public/i18n/production-planning`, its navigation i18n keys, `blueprint/production-planning/`,
`blueprint/packages/production-planning.yaml`, its mirror under `packages/cli/src/templates`,
`scripts/packager/production-planning-package.test.mjs` and its entries in
`business-rules-sidecar-mirror.test.mjs` and `manual-sidecar-mirror.test.mjs`, its entry in
`MANIFEST_PACKAGES`, `PACKAGES` and catalyst's `aurora.lock.yaml`, its specs (delta REMOVED), and its
CI steps. Catalyst's composition files are regenerated from the remaining manifests (they are
generator output). Catalyst's database loses the tables through a Drizzle migration produced by
`pnpm db:generate` (catalyst has no production data). Inline fixture strings that merely use
`production-planning` as a name in CLI and core tests are not client code and stay. HR-BRIDGES-004 is
honoured: the port, its adapter and both assembly points go together.

### D11. Tradichem migration (manual, one time)

The owner's procedure, completed with three measured facts: a clean merge is committed at once (no
"before committing" window), the generated composition files lose every `production-planning`
registration, and Tradichem has no `blueprint/production-planning/*.module.yaml`.

1. In catalyst, before the removal: port to Tradichem whatever catalyst holds that Tradichem lacks
   (today: the four business-rule files, the ten `*.module.yaml` and `.locks/`).
2. In Tradichem, on a clean `main`: remove `production-planning` from `aurora.lock.yaml`, commit.
3. `catalyst upgrade` with the new CLI. The merge deletes every unchanged `production-planning` file
   and drops its registrations from the generated composition files; a file Tradichem changed shows
   as a modify/delete conflict.
4. Restore the files from the commit before the merge: `git checkout ORIG_HEAD -- <the manifest's
   copy paths>` (plus `blueprint/production-planning/` and the navigation i18n keys); on a conflicted
   merge, resolve each modify/delete by keeping the file.
5. Register the bounded context in `project.composition.ts` of both stacks (module, bridges provider
   and adapter, Drizzle schema and relations with the three `iamAccount` relations, field schemas of
   the twelve aggregates, route, `projects` navigation, icons).
6. Rerun `pnpm back:graphql:types`, build both stacks, commit, push `main` and `aurora/scaffold`.

From then on `production-planning` is project-owned in Tradichem: `catalyst generate` registers it in
`project.composition.ts`. Documented in `packages/cli/README.md` as "Leave a package the CLI no longer
ships".

### D12. IAG7 migration (manual, one time)

Measured deadlock: the new CLI's `upgrade` refuses IAG7's plain `business-partner-portal`, and `add
--from` refuses because `cliVersion` (3.1.4) differs from the running CLI. So the entry is edited by
hand: replace `- business-partner-portal` with `- name: business-partner-portal` /
`source: <repository>`, commit, run `catalyst upgrade`. The rendering carries the same package fetched
at the new tag; the merge is the ordinary upgrade delta. Documented beside D11 in
`packages/cli/README.md`.

### D13. Test strategy and runners

TDD applies to the hand-written CLI and packager code; runners:
`pnpm --dir packages/cli test` (mocha; scope with
`pnpm --dir packages/cli exec mocha --forbid-only "<file>"`) and `pnpm test:packager`
(`node --test`, scope with `node --test <file>`). Fetch tests use a local bare git repository with a
tag as `source` (no network). AC #2 is verified with `pnpm --dir packages/cli build` followed by
`npm pack --dry-run --ignore-scripts --json` from `packages/cli`, filtered for both names; plain
`npm pack --dry-run` would also rewrite tracked docs through `prepack`.

### D14. Terminology

The existing spec `framework-solution-boundary` uses "solution" for `backend/src/@app/` (the
application consuming `packages/core-back`). This change's "framework solution" is a package kind.
No spec is renamed; the README text defines the package kinds explicitly to avoid the clash.

## Risks / Trade-offs

- [A CLI release whose solution push fails leaves projects with a `source` entry unable to upgrade to
  that version] → the push runs right after the npm publish, and its failure message names the version
  and the commands that finish the push from the kept clone.
- [Losing CI build coverage of `business-partner-portal` on a scaffold] → the scaffold-build job
  publishes the solution tree from the monorepo with the packager, turns it into a local git
  repository tagged with the CLI version and runs `catalyst add business-partner-portal --from
  file://<that repository>` after `sap-integration`, then builds both stacks and loads the graph. It
  needs no credential. It does not exercise the private repository itself, only what the release
  step would push to it.
- [Tradichem's merge silently deletes files] → the procedure restores them from `ORIG_HEAD` before
  anything else, and step 1 guarantees nothing catalyst-only is lost.
- [Every manifest test helper must declare `kind`] → one default in each helper; the mandatory field
  is the point, not a cost to avoid.

## Migration Plan

1. Land the CLI and packager changes and the `production-planning` removal in one release.
2. Create the `business-partner-portal` repository and push its first tag with that release.
3. Migrate IAG7 (D12) and Tradichem (D11) on their next upgrade.
4. Rollback: a project keeps working at its current CLI version; reverting means pinning the
   previous CLI, whose tarball still carries both packages.

## Open Questions

1. Resolved 2026-11-21: the framework-solution repositories live in the `aurorajs-ai` organization
   (`git@github.com:aurorajs-ai/business-partner-portal.git`). A client project reads them with the
   developer's own git credentials; offline use is T-424.
2. Resolved 2026-11-20: the release step pushes to each solution repository with the releaser's own
   git credentials, as `releasePackage` already does for catalyst. The releaser needs write access to
   every solution repository; no deploy key or machine user is created.
