# Tasks

Test runner: `pnpm cli:test` from the worktree root; while iterating, scope it to the file under test with `pnpm --dir packages/cli exec mocha --forbid-only <test file>` (run with `OCLIF_TEST_ROOT` as the package's `test` script does when the test needs it).

## 1. Setup

- [x] 1.1 Run `pnpm --dir packages/cli install` in the worktree and verify `pnpm cli:test` runs green on the untouched tree (baseline).

## 2. The `runner` declaration

- [x] 2.1 Write failing tests in `packages/cli/test/deploy/deployment-resolver.test.ts` (and `config.test.ts` for the raw parse): `runner: true` resolves to `true`, absence resolves to `false`, `runner: "yes"` adds `environments.<env>.runner "yes" is not valid: true or false is required.` to the single error together with other declaration errors; verify they fail.
- [x] 2.2 Parse `environments.<env>.runner` in `packages/cli/src/deploy/domain/config.ts` and validate/resolve it in `resolveEnvironment` (`packages/cli/src/deploy/domain/deployment-resolver.ts`) following the `back.redis` pattern (design D9); verify the 2.1 tests pass.
- [x] 2.3 Document `runner` (commented, default false) in `packages/cli/aurora.example.yaml` and extend `test/deploy/aurora-example.test.ts` if it enumerates environment keys; verify that test passes.

## 3. CI/CD port: variables and runners

- [x] 3.1 Write failing tests in `packages/cli/test/deploy/github-cicd.adapter.test.ts` for `deleteVariables`, `createRunnerRegistrationToken`, `findRunnerByName` (paginated list, match by exact name, `undefined` when absent) and `deleteRunner`: exact `gh` argv (no shell), and the registration token appears neither in any argv nor in any logger call; verify they fail.
- [x] 3.2 Add the four operations to `packages/cli/src/deploy/ports/cicd.port.ts` (JSDoc: the token is returned, never logged) and implement them in `packages/cli/src/deploy/adapters/github-cicd.adapter.ts` with `gh api` / `gh variable delete` (design D8); verify the 3.1 tests pass and every other `CiCdPort` test double still compiles (`pnpm cli:test`).

## 4. Playbook variables and the `runner` role

- [x] 4.1 Write failing tests in `packages/cli/test/deploy/playbook-vars.test.ts`: `runner_identities` lists only the run's identities with `runner: true` (identity, repo URL `https://github.com/<repo>`, GitHub name `<project>-<env>`, derived account name `catalyst-runner-<10 hex of sha256(identity)>`), `runner_absent` lists the run's other identities, both sorted; verify they fail.
- [x] 4.2 Extend `PlaybookVars` and `buildPlaybookVars` in `packages/cli/src/deploy/domain/playbook-vars.ts` (design D3, D8); verify the 4.1 tests pass.
- [x] 4.3 Pin `actions_runner_version` and `actions_runner_sha256` (`x64`, `arm64`) of the latest `actions/runner` release in `packages/cli/ansible/coolify-server/vars/pins.yml`, taking the checksums from the release page; verify each checksum by downloading the asset and running `sha256sum`.
- [x] 4.4 Write the role `packages/cli/ansible/coolify-server/roles/runner/` (tasks, handlers) per design D3–D8 and D10: per-identity account (locked, no sudo, not in `docker`), `/opt/catalyst-runner/<identity>/` with modes, pinned tarball with checksum, `catalyst-runner@.service` template plus per-instance `User=` drop-in, registration only when `.runner` is absent with `ACTIONS_RUNNER_INPUT_TOKEN` from `lookup('env', 'CATALYST_RUNNER_TOKEN')` under `no_log`, a failure message naming the environment and the expired/invalid token, enabled and started service, removal of every `runner_absent` identity, check-mode drift reporting without a token; add it to `site.yml` after `backup` with tag `runner` and update the vars comment; verify with `ansible-playbook --syntax-check` on `site.yml`.
- [x] 4.5 Document the role in `packages/cli/ansible/README.md` (what it installs, file/owner/mode table, secrets entry for `CATALYST_RUNNER_TOKEN`, the pinned-versions table row and how to bump it, why self-update stays on); verify every path the section names exists in the role.

## 5. Provision wiring

- [x] 5.1 Write failing tests in `packages/cli/test/deploy/coolify-platform.adapter.test.ts`: in `provision` mode with at least one runner identity on the server, the adapter requests one registration token right before that server's playbook and sends it only inside the stdin secrets JSON as `CATALYST_RUNNER_TOKEN`; no request without runner identities; no request in `audit` mode; the token never appears in argv or in the logger; verify they fail.
- [x] 5.2 Pass the `CiCdPort` to `CoolifyPlatformAdapter` (`packages/cli/src/deploy/factories/adapter.factory.ts`, `packages/cli/src/commands/provision/index.ts`) and add the token to `runPlaybook`'s secrets in `packages/cli/src/deploy/adapters/coolify-platform.adapter.ts` (design D5); verify the 5.1 tests pass.
- [x] 5.3 Write failing tests in `packages/cli/test/deploy/coolify-application.adapter.test.ts`: with `runner: true`, `<ENV>_DEPLOY_RUNNER` is set to `["self-hosted","<project>-<env>"]` only when it differs (zero changed items when equal); without it, the runner `<project>-<env>` is deleted when registered and `<ENV>_DEPLOY_RUNNER` deleted when present, each reported as a changed item, and nothing is called or reported when both are absent; verify they fail.
- [x] 5.4 Implement the variable and the deregistration in `ensureGithub` (`packages/cli/src/deploy/adapters/coolify-application.adapter.ts`, design D8); verify the 5.3 tests pass and `test/deploy/provision.service.test.ts` stays green.

## 6. Workflow template

- [x] 6.1 Write failing tests in `packages/cli/test/commands/pipeline/coolify-set.test.ts` that parse the generated `.github/workflows/deploy.yml`: jobs `build-backend`, `deploy-backend`, `build-frontend`, `deploy-frontend`; build jobs on `ubuntu-latest` with today's steps, permissions and `changes` conditions; each deploy job `needs` `resolve` and its build job, has `permissions: {}`, the `fromJSON(vars[format('{0}DEPLOY_RUNNER', …)] || '"ubuntu-latest"')` `runs-on`, and exactly one step, the deploy step, which alone reads `<ENV>_DEPLOY_SSH_KEY`; verify they fail.
- [x] 6.2 Split the jobs in `packages/cli/src/templates/pipeline/github/coolify/.github/workflows/deploy.yml` (design D1, D2) and update its header comment; verify the 6.1 tests pass and `actionlint` (if available locally) reports no error on the generated file.

## 7. User documentation

- [x] 7.1 Update the deployment guide in `packages/cli/README.md`: replace "Known limit: SSH must reach the server from GitHub" with the reachability condition (hosted runner vs `runner: true` plus outbound HTTPS to the domains of the Runner contract in `packages/cli/ansible/README.md`, and `gh` admin rights on the repository), add `runner` to the inline `aurora.yaml` keys, describe what provision installs and removes, the `<ENV>_DEPLOY_RUNNER` variable, and the security posture (deploy step only, account outside `docker` and without sudo, no inbound port, branch protection on `environments/**` and `.github/workflows/` recommended); verify no remaining sentence states that a VPN breaks deployments (`grep -n "VPN" packages/cli/README.md`).

## 8. Verification

- [x] 8.1 Run the full `pnpm cli:test` and `pnpm cli:build`; verify both exit zero.
- [x] 8.2 Verify on a real Ubuntu 24.04 VM behind no public SSH (or the ACME dev server, with the owner's go-ahead): `provision` with `runner: true` (runner online, variable set), second `provision` reports zero changed items, `provision audit` clean, a push to `environments/<env>` deploys both halves with the deploy jobs on the self-hosted runner, `runner: false` + `provision` removes runner, registration and variable, `provision audit` clean; record the evidence in the Backlog task T-464.
- [x] 8.3 SPEC CONFORMITY: in FRESH context, a read-only verifier (not the implementer; Read/Grep/Glob plus Bash for scoped tests only) walks every requirement and scenario of `specs/cli-app-deployment/spec.md` and `specs/cli-server-provisioning/spec.md` in this change and classifies each as implemented, partial or missing with evidence (file:line and covering test); every partial or missing item goes back to implementation before 8.4.
- [x] 8.4 Security review: run `/security-review` over the change's diff in FRESH context, not by the implementer (registration token handling, runner account privileges, systemd hardening, `gh` argv, workflow `permissions`); fix every confirmed finding and verify the fixes with the scoped tests.
- [x] 8.5 Final verification: `judgment-day` in FRESH context (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge) plus `/code-review high` over the `packages/` diff; the judges assess test quality (each new test fails when its logic is broken). Verify every verified finding is fixed and `pnpm cli:test` is green.

## Workflow follow-up

- Open the pull request to `main` from `task/T-464` after section 8 is complete.
- Archive the change with `/openspec-archive-change` once the pull request is merged; no business-rules promotion applies (`## Business rules affected`: None).
