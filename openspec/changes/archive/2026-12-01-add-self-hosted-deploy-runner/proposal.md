# Proposal

Backlog task: T-464.

## Why

The `github/coolify` workflow runs every job, including the SSH deploy step, on GitHub-hosted runners, so a server is deployable only when its SSH port is reachable from the internet. Servers that are reachable only through a client VPN cannot be deployed today: the ACME servers (Ubuntu 24.04, Azure, private addresses behind a FortiGate VPN) have outbound HTTPS to GitHub and GHCR, but no GitHub-hosted runner can reach them. The current spec records this as a known limit; a real client now hits it.

## What Changes

- New optional per-environment declaration `environments.<env>.runner` (boolean, default `false`) in `aurora.yaml`. A non-boolean value is a validation error raised before any remote action, like `back.redis`.
- The `github/coolify` workflow template splits each half into a build job and a deploy job, for every project (one template shape, not conditional on the YAML): `build-backend` → `deploy-backend`, `build-frontend` → `deploy-frontend`. The build jobs keep everything that runs today (checkout, install, tests, image build, GHCR push) on `ubuntu-latest`. The deploy jobs hold only the existing SSH deploy step, depend on their build job, need no artifact from it, and run on the runner named by the GitHub variable `<ENV>_DEPLOY_RUNNER` (a JSON label list read with `fromJSON`), or on `ubuntu-latest` when the variable is absent. Projects that regenerate the pipeline see the job split; with `runner` undeclared, the deployment behaves as today.
- `catalyst provision` installs a GitHub Actions self-hosted runner on the environment's server when `runner: true`, through a new Ansible role `runner` that follows the existing role pattern: the official `actions/runner` release at a version pinned by the CLI (with checksum), a dedicated system user outside the `docker` group, registration with name and label `<project>-<env>`, a systemd service, idempotent on re-run. The registration token is requested from the GitHub API through `gh` on the developer's machine and reaches the playbook as a secret on standard input.
- `catalyst provision` sets `<ENV>_DEPLOY_RUNNER` to `["self-hosted","<project>-<env>"]` when `runner: true`. When the environment does not declare `runner: true`, provisioning removes the environment's runner from the server, deregisters it from GitHub and deletes the variable, so no environment keeps targeting a runner the YAML no longer declares.
- `catalyst provision audit` reports a declared runner whose service is not running or not configured, and an undeclared runner still present for an identity of the run, as drift.
- The `CiCdPort` gains the operations the runner needs: delete a variable, create a registration token, find a runner by name, delete a runner.
- `packages/cli/README.md` documents `runner`, what provision installs, the security posture of the self-hosted runner, and replaces the known-limit bullet ("SSH must reach the server from GitHub") with the condition for servers behind a VPN: `runner: true` and outbound HTTPS to GitHub and GHCR.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cli-app-deployment`: the workflow requirement changes (build and deploy jobs, deploy job placement from `<ENV>_DEPLOY_RUNNER`); a new requirement declares the per-environment runner, its validation, the GitHub variable and the removal path; the documentation requirement replaces the VPN known limit with the runner condition.
- `cli-server-provisioning`: the server layer gains the runner item; the remote-execution secrets requirement adds the registration token and the runner's own credential files as an allowed clear-text copy.

## Processes affected

None. The change touches only the CLI (`packages/cli/`); no `blueprint/<bc>/processes.yaml` covers it.

## Business rules affected

None. No bounded context of the catalog covers the CLI's deployment flow; the change touches no aggregate with rules.

## Harness rules applicable

None. No active Harness Rule has a `byPath` pattern matching `packages/cli/**` (checked against `blueprint/harness-rules-index.json`).

## Impact

- Template: `packages/cli/src/templates/pipeline/github/coolify/.github/workflows/deploy.yml`.
- Declaration parsing and validation: `packages/cli/src/deploy/domain/config.ts`, `packages/cli/src/deploy/domain/deployment-resolver.ts`, `packages/cli/aurora.example.yaml`.
- Playbook: new role `packages/cli/ansible/coolify-server/roles/runner/`, `site.yml`, `vars/pins.yml`, `packages/cli/src/deploy/domain/playbook-vars.ts`, `packages/cli/ansible/README.md`.
- Provision flow: `packages/cli/src/deploy/adapters/coolify-platform.adapter.ts` (token as playbook secret), `packages/cli/src/deploy/adapters/coolify-application.adapter.ts` (variable and deregistration), `packages/cli/src/deploy/ports/cicd.port.ts`, `packages/cli/src/deploy/adapters/github-cicd.adapter.ts`, `packages/cli/src/deploy/factories/adapter.factory.ts`.
- Documentation: `packages/cli/README.md`.
- GitHub: `gh` must be authenticated with admin rights on `project.repo` only for an environment that declares `runner: true` and when removing one (its `<ENV>_DEPLOY_RUNNER` variable exists). A provision of environments that never used a runner calls no runner API, so write access stays sufficient for them.
- Server: outbound HTTPS to `github.com`, `api.github.com`, `*.actions.githubusercontent.com`, `results-receiver.actions.githubusercontent.com`, `*.blob.core.windows.net`, `objects.githubusercontent.com`, `objects-origin.githubusercontent.com`, `github-releases.githubusercontent.com`, `github-registry-files.githubusercontent.com`, `release-assets.githubusercontent.com`, `ghcr.io` and `pkg-containers.githubusercontent.com` is required for a runner environment; no inbound port is opened. The list follows [GitHub's "Accessible domains by function"](https://docs.github.com/en/actions/reference/runners/self-hosted-runners); GitHub may change it.
