# Proposal

## Why

Two defects in the pipeline set stop fixes from reaching installed projects. First, after a force push to `environments/<env>`, the `changes` job of the `github/coolify` workflow runs `git diff $BEFORE $AFTER` with a `BEFORE` the checkout does not hold; it fails with `fatal: bad object` and nothing deploys (iag7, run 46869794656, 2026-12-02). Second, `catalyst pipeline` copies its files straight into the working tree and `catalyst upgrade` never renders them, so a template fix never reaches a project: iag7 served stale translations until the frontend/Dockerfile i18n no-cache rule was applied by hand (iag7 PR #27), and tradichem still runs the October pipeline.

## What Changes

- The `changes` job of `pipeline/github/coolify/.github/workflows/deploy.yml` deploys both halves when `BEFORE` is not a commit of the checkout (`git cat-file -e "$BEFORE^{commit}"` fails), exactly like the existing first-push branch.
- `aurora.lock.yaml` gains an optional field `pipeline: <ci-platform>/<hosting-platform>` (for example `github/coolify`). Absent means the project has no pipeline set. The parser keeps rejecting every other unknown field.
- **BREAKING** `catalyst pipeline` stops copying files into the working tree. It records the chosen set in the lockfile and goes through the same render, commit on `aurora/scaffold` and `git merge` path as `catalyst add`, with the same preconditions (lockfile present, running CLI equal to `cliVersion`, `aurora/scaffold` present). The `--force` flag is removed: the merge keeps project edits, and a pristine file is restored with `git checkout aurora/scaffold -- <path>`.
- Every render (`catalyst add`, `catalyst upgrade`, `catalyst pipeline`) adds the files of the declared set to the rendering and keeps the `pipeline` field in the rewritten lockfile. A lockfile without the field renders no pipeline file. The CLI never infers a set from the presence of `.github/workflows/deploy.yml`.
- A lockfile that declares a set the running CLI does not ship stops the command before any git write, naming the set.
- The adoption of a project that already holds the pipeline files (run `catalyst pipeline` once, resolve an add/add conflict where the files differ) is documented in the CLI README and in the `pipeline` command description.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cli-app-deployment`: the `Pipeline template set for Coolify` requirement changes from a direct copy with `--force` to a lockfile declaration merged through `aurora/scaffold`; the `Workflow builds, publishes and deploys` requirement deploys both halves when the previous commit is missing from the checkout.
- `bc-package-installation`: the lockfile contract gains the `pipeline` field, and every render carries the declared set.
- `cli-scaffold-upgrade`: `catalyst upgrade` updates the declared pipeline set with the three-way merge, and renders none when the lockfile declares none.

`package-installer-cli` holds the per-package installer requirements and no lockfile or render contract, so it receives no delta.

## Processes affected

None. The `cli` bounded context has no `blueprint/cli/processes.yaml`; the change touches no business process.

## Business rules affected

None. The catalog has no rule for the `cli` bounded context, and no rule of another bounded context governs `packages/cli/`.

## Harness rules applicable

None. No active Harness Rule has a `byPath` pattern matching `packages/cli/**` or `openspec/**`; the only CLI-adjacent pattern, `scripts/packager/**` (HR-ARTIFACTS-001), is not touched.

## Impact

- Code: `packages/cli/src/generator/domain/project-lockfile.ts` (field, parse, serialize), `packages/cli/src/generator/handlers/render-project.ts` (copies the declared set), `upgrade.handler.ts` and `install-package.handler.ts` (pass the field through), `packages/cli/src/commands/pipeline/index.ts` (render and merge, no `--force`), `packages/cli/src/templates/pipeline/github/coolify/.github/workflows/deploy.yml`.
- Tests: `test/generator/domain/project-lockfile.test.ts`, `test/generator/handlers/{render-project,upgrade-project,install-package}.test.ts`, `test/commands/pipeline/{index,coolify-set}.test.ts`.
- Docs: `packages/cli/README.md` (adoption, deploy guide), `packages/cli/CLAUDE.md` ("Pipeline sets", lockfile), `packages/cli/src/templates/pipeline/README.md`, the `pipeline` and `upgrade` command descriptions (sources of `docs/pipeline.md` and `docs/upgrade.md`), `.claude/skills/catalyst-cli/SKILL.md` (packages table).
- Installed projects: generation contract change (consented). A project whose lockfile has no `pipeline` field is unaffected by `catalyst upgrade`. iag7 adopts with a clean add/add merge (files byte-identical to the current template, measured 2026-12-05); tradichem resolves conflicts once (50 lines in `deploy.yml`, 5 in `backend/Dockerfile`).
- Security surface: not touched (no authentication, secrets, endpoints or token handling; the workflow edit is in the `changes` job, which reads no secret).
