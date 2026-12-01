# Design

## Context

See proposal.md - Why. The constraints that shape the approach:

- The `github/coolify` workflow (`packages/cli/src/templates/pipeline/github/coolify/.github/workflows/deploy.yml`) has one job per half that checks out, installs, tests, builds, pushes to GHCR and, as its last step, runs `ssh catalyst-deploy@$DEPLOY_HOST backend|frontend`. Only that last step reads `<ENV>_DEPLOY_SSH_KEY`. Coolify pulls `<image>:<env>` from GHCR itself, so the deploy step needs nothing the build produced on the runner.
- The server layer is one Ansible playbook (`packages/cli/ansible/coolify-server/site.yml`). Declarations arrive as extra vars built by `playbook-vars.ts`; secrets arrive as a JSON object on the standard input of `run-playbook.sh`, which exports each entry as an environment variable that tasks read with `lookup('env', ...)` under `no_log`. The `backup` role shows the per-identity pattern: a list of identities that declare the feature (`backup_schedules`) and a list of identities of the run that do not (`backup_unscheduled`), whose state is removed; identities outside the run are never touched. Pinned upstream releases live in `vars/pins.yml` as a version plus one sha256 per architecture.
- `catalyst provision audit` runs the same playbook with `--check --diff`; anything a role would change is drift.
- GitHub state is written by the application layer (`coolify-application.adapter.ts`, `ensureGithub`) through `CiCdPort` (`github-cicd.adapter.ts`, `gh` with argv and stdin, no shell). The port has no delete-variable operation and no runner operations today. The server layer (`coolify-platform.adapter.ts`) runs before the application layer for every server.
- Facts measured in session (2026-11-30), used below:
  - The runner listener long-polls GitHub over outbound HTTPS (message connection timeout 60 s in actions/runner `RunnerServer.cs`; on errors a random backoff of 15–30 s, then 30–60 s). It needs no inbound port.
  - The runner's argument parser (`src/Runner.Listener/CommandSettings.cs`) reads any argument from an environment variable `ACTIONS_RUNNER_INPUT_<NAME>`, removes the variable from its own environment after reading it, and masks the values of secret arguments. `ACTIONS_RUNNER_INPUT_TOKEN` therefore delivers the registration token without an argument list.
  - GitHub's autoscaling page: a runner registered with `--disableupdate` must be updated within 63 days of a new release, or "the GitHub Actions service will not assign jobs to it".
  - GitHub's "Secure use reference": self-hosted runners "can be persistently compromised by untrusted code in a workflow", and the reference asks what sensitive data and network access the machine has. Docker's documentation: control of the Docker daemon is root-equivalent ("the container can alter your host filesystem without any restriction").
  - Registration tokens expire one hour after they are created.

## Goals / Non-Goals

**Goals:**

- A server reachable only through a VPN, with outbound HTTPS to GitHub and GHCR, is deployable with the same deploy key, forced command and deploy script as any other server.
- The code that runs on the client's production server is the smallest possible: one `ssh` invocation written by the CLI's own template.
- One workflow shape for every project; `runner` changes only where the deploy job runs.

**Non-Goals:**

- Running build, test or image jobs on the self-hosted runner.
- Ephemeral or autoscaled runners, runner groups, organization-level runners.
- Auditing the GitHub side (variable, registration) from `provision audit`: the audit stays a server-layer, read-only check, as today.
- Larger runners with Azure private networking (noted as an alternative, not built).

## Decisions

### D1. Split each half into a build job and a deploy job, for every project

`build-backend`/`build-frontend` keep today's steps, permissions (`contents: read`, `packages: write`) and the `changes`-based conditions, on `ubuntu-latest`. `deploy-backend`/`deploy-frontend` have `needs: [resolve, build-<half>]`, `permissions: {}` (the deploy step uses no `GITHUB_TOKEN`), no checkout, and a single step: today's deploy step unchanged. The default `success()` condition already skips a deploy job whose build job was skipped or failed, so no extra `if` is needed.

`runs-on` of the deploy jobs: `${{ fromJSON(vars[format('{0}DEPLOY_RUNNER', needs.resolve.outputs.env_prefix)] || '"ubuntu-latest"') }}`. `vars` and `needs` are both available to `runs-on`; the fallback is the JSON string `"ubuntu-latest"`, so `fromJSON` returns a label in both cases.

- Alternative rejected: run the whole job on the self-hosted runner. The template stays simpler, but checkout, `pnpm install` (third-party code with install scripts), tests and third-party build actions would run on the client's production server, which also needs Docker access to build images: root-equivalent control for code the CLI does not write.
- Alternative rejected: make the split conditional on the YAML. Two template shapes for one workflow double what `pipeline` must test and what a developer must read, for no behavioral gain: with `<ENV>_DEPLOY_RUNNER` absent, the split workflow deploys exactly as today.
- Cost accepted: one extra job start per half (a GitHub-hosted job spin-up, about seconds) on projects without a runner.

### D2. The deploy step keeps SSHing to `<ENV>_DEPLOY_SSH_HOST`

On the self-hosted runner the step is byte-identical: it connects to the declared host and port, which on a VPN server is the address the laptop already uses and which the server reaches itself. The forced command, the deploy key, strict host-key checking and the `restrict` options stay the only path to Coolify, so the runner gains no privilege the GitHub-hosted runner did not have. No special case (no local socket, no direct call to the deploy script).

### D3. Per-identity runner on the server, named by the deploy identity

Server-side names use the deploy identity `<project>.<env>`, which is unambiguous (names forbid dots): directory `/opt/catalyst-runner/<identity>/` (root-owned parent `0755`, identity directory owned by the runner account, `0700`), work directory `_work` inside it, systemd unit `catalyst-runner@<identity>.service`. GitHub-side name and label are `<project>-<env>` (decision of the user); a repository holds one project, so the name is unique within its scope.

Principle: root never reads or writes a file through a path the runner account controls. Any job on the runner runs as that account, so it controls the identity directory and can plant symlinks in it; root unpacking or copying there would follow them (an arbitrary file written as root, or a root-only file copied into one the account reads). Inside the identity directory the role therefore unpacks the tarball and places `runsvc.sh` as the runner account (`env -i … setpriv --reuid=<account> … -- tar|install`), exactly like the registration (D5). Root only creates the directory itself (its parent is root-owned, so the account cannot swap it), reads metadata (`stat`, `creates`) and removes the whole tree (D8; the file module's recursive removal does not follow symlinks). The pinned tarball stays in a root-owned cache outside the tree.

One system account per identity, so a workflow that compromised the runner of one project cannot tamper with the runner of another project on the same server. Linux account names are limited to 32 characters and identities can be longer (`acme-business-partner-portal.prod` is 33), so the account is `catalyst-runner-<first 10 hex characters of sha256(identity)>` (26 characters), with the identity in its GECOS field. The account has a locked password, a home in its runner directory, no sudo rights, and is not in the `docker` group.

### D4. Own systemd unit instead of the runner's `svc.sh`

`svc.sh` names the unit after the repository and the runner name and gives no control over hardening. The role writes a template unit `catalyst-runner@.service` that runs `/opt/catalyst-runner/%i/runsvc.sh` as `User=` the identity's account (via a per-instance drop-in, since the account name is derived), with `KillMode=process`, `KillSignal=SIGTERM`, `TimeoutStopSec` and `Restart=always` as in the upstream template, plus `NoNewPrivileges=yes`, `ProtectSystem=full`, `PrivateTmp=yes`. The unit is enabled, so the runner starts at boot.

### D5. Registration: token requested on the laptop, delivered on standard input

When the run includes at least one identity with `runner: true` and the mode is `provision`, the server layer asks `CiCdPort.createRunnerRegistrationToken({ repo })` (`gh api -X POST repos/{repo}/actions/runners/registration-token`) immediately before that server's playbook run, and adds it to the secrets JSON as `CATALYST_RUNNER_TOKEN`. The platform adapter receives the `CiCdPort` for this. The token is requested per server, just before use, so a multi-server run cannot spend the one-hour lifetime on an earlier server. `audit` never requests a token.

The role registers with `config.sh --unattended --url https://github.com/<repo> --name <project>-<env> --labels <project>-<env> --work _work --replace`, run as the runner account under `no_log: true`. The token is NOT passed through `lookup('env')` or a task `environment:` entry: Ansible writes both into module arguments or the module's command line. The task is one shell command: the shell expands `$CATALYST_RUNNER_TOKEN` from the environment of the playbook run into the builtin `printf`, which writes it to a pipe; `env -i` (with only `PATH` and `HOME`) then `setpriv` start the runner account's process, which reads the token from the pipe into `ACTIONS_RUNNER_INPUT_TOKEN` and `exec`s `config.sh`. The empty environment matters because a process of the runner account exposes its environment to every job of that account (`/proc/<pid>/environ`), and the playbook run holds every secret of the run (the Coolify admin password, the GHCR token, backup secrets). The token never enters an argument list, the Ansible output or a file. `--replace` takes over a stale registration of the same name (for example after the server was rebuilt), so a re-install needs no manual cleanup on GitHub. One aurora.yaml is one repository, so one token serves every runner identity of the run.

Alternative rejected: request the token on the server with a GitHub credential stored there. It would put a credential with repository admin rights on the client's server.

### D6. Idempotency: the local `.runner` file decides registration

The role registers only when `/opt/catalyst-runner/<identity>/.runner` is absent. The file is written by `config.sh` on success and holds no secret. When it is present, the role only ensures the unit, the drop-in and the service state (enabled, started): a second run reports zero changed items, and an unused token simply expires. The GitHub API is not consulted to decide registration: the server-side file is the state the server layer owns, and `--replace` covers the GitHub side when it is stale.

A token request is not a changed item: it is a per-run credential, like the per-run Coolify API token, outside the declared state.

### D7. Runner version: pinned install, upstream self-update kept on

`vars/pins.yml` gains `actions_runner_version` and `actions_runner_sha256: { x64: ..., arm64: ... }` (the release asset names use `x64`/`arm64`; the role maps `dpkg --print-architecture` `amd64` → `x64`). The pinned tarball is downloaded with `get_url` and its checksum, and unpacked only when the runner is not yet configured.

`--disableupdate` is not passed. With updates disabled, GitHub stops assigning jobs to a runner that is not updated within 63 days of a new release, so every runner environment would stop deploying unless a new CLI was released and every server re-provisioned in that window. The pin is therefore the install version, not a held version; the runner updates itself from github.com, which the server must reach anyway. Consequence: the audit does not compare the runner's version.

### D8. Removal follows the `backup_unscheduled` pattern

`playbook-vars.ts` adds `runner_identities` (identities of the run with `runner: true`, each with its repo URL and GitHub name) and `runner_absent` (identities of the run without it). For each absent identity the role stops and disables the service, removes its drop-in, the directory and the account. It does not run `config.sh remove` (that needs a removal token); the GitHub registration is deleted by the application layer instead.

The application layer, in `ensureGithub`:

- `runner: true`: set `<ENV>_DEPLOY_RUNNER` to `["self-hosted","<project>-<env>"]` when it differs. The server layer ran first, so the variable never points at a runner that was not registered.
- otherwise, gated on `<ENV>_DEPLOY_RUNNER` as `listVariables` returns it. Absent: no runner API is called and nothing is reported. Present: find the runner named `<project>-<env>` (`gh api repos/{repo}/actions/runners --paginate`), delete it by id when registered (`gh api -X DELETE repos/{repo}/actions/runners/{id}`), then delete the variable last (`gh variable delete`). Each deletion is a changed item.

Why the gate. GitHub's runner list requires repository admin rights. The variable is the CLI's own marker that a runner may exist, so gating on it keeps write-only `gh` rights sufficient for every project that never used a runner, exactly as before this change. The variable goes last because it is that marker: a failure between the two deletions leaves it in place and the next provision retries. Accepted cost: a variable deleted by hand leaves a registered runner that the CLI no longer looks for; it stays visible in the repository's runner settings, where the owner removes it.

The server layer needs no such gate: removing a runner of an identity of the run is a local no-op where nothing is installed (the service drop-in, the directory and the account are absent) and calls no GitHub API.

`CiCdPort` gains `deleteVariables`, `createRunnerRegistrationToken`, `findRunnerByName` and `deleteRunner`; the GitHub adapter implements them with `gh` argv only. The registration token is returned to the caller and never logged.

### D9. Validation

`config.ts` parses `environments.<env>.runner` as raw input; `resolveEnvironment` in `deployment-resolver.ts` adds `environments.<env>.runner "<value>" is not valid: true or false is required.` to `errors[]` when it is present and not a boolean, the same shape as `back.redis`, and resolves `runner: boolean` (default `false`) on the environment. `aurora.example.yaml` documents the key.

### D10. Audit

In check mode the role reports drift when a declared identity has no `.runner` file, or its unit is not enabled or not active, and when an absent identity still has a directory, unit or account. It needs no token in check mode: the registration task is skipped in check mode and its absence is reported through a debug task marked changed, like the `backup` role's rclone check.

### D11. Test strategy

Runner: `pnpm cli:test` from the worktree root (after `pnpm --dir packages/cli install`), scoped while iterating with `pnpm --dir packages/cli exec mocha --forbid-only <file>`. Test-first per piece:

- `test/deploy/deployment-resolver.test.ts`, `test/deploy/config.test.ts`, `test/deploy/aurora-example.test.ts`: the `runner` declaration and its error.
- `test/deploy/playbook-vars.test.ts`: `runner_identities` / `runner_absent`, sorted, only identities of the run.
- `test/deploy/github-cicd.adapter.test.ts`: argv of each new `gh` call; the token reaches neither argv nor the logger.
- `test/deploy/coolify-platform.adapter.test.ts`: `CATALYST_RUNNER_TOKEN` in the stdin JSON only when the run has a runner identity and the mode is provision; never in argv.
- `test/deploy/coolify-application.adapter.test.ts`: variable set when differing, nothing when equal, deregistration plus variable deletion when undeclared, nothing when already absent.
- `test/commands/pipeline/coolify-set.test.ts`: the generated workflow parses as YAML, has the four jobs, the deploy jobs `needs` their build job, hold only the deploy step, carry `permissions: {}` and the `fromJSON` `runs-on` expression; build jobs stay on `ubuntu-latest`.
- The Ansible role is verified by `ansible-playbook --syntax-check` and, at the end, on a real VM (provision, re-run zero changed, audit clean, switch off, audit clean), as the existing roles are.

## Risks / Trade-offs

- [A compromised workflow on the self-hosted runner persists on the production server] → The runner runs only the template's `ssh` step, has no Docker, sudo or Coolify access, and its account is per identity. Anyone who can push to `environments/<env>` or change the workflow can already deploy; the runner adds a foothold inside the VPN, which the README states.
- [Workflow changes by a repository writer can target the runner with arbitrary steps] → Same trust boundary as the deploy key today (a writer can already run arbitrary code with the deploy key on a hosted runner). The new exposure is reach: a workflow on any branch can target the repository-level runner, so write access to the repository means a job inside the VPN. The README states it and tells owners to grant write access accordingly; branch protection does not narrow it.
- [Backend and frontend deploys of one environment serialize on one runner] → Each deploy step is short (it waits for Coolify); accepted.
- [Between the server-layer removal and the application-layer deregistration, a queued deploy job waits for an offline runner] → The window is one provision run; the job runs on the hosted runner once the variable is deleted and the run is re-triggered.
- [The registration token expires mid-run (one hour)] → It is requested per server right before the playbook; if `config.sh` still fails with an expired or invalid token, the role fails with a message naming the environment and stating that a new `provision` requests a new token.
- [`gh` lacks admin rights on the repository] → Needed only for an environment that declares `runner: true` or whose `<ENV>_DEPLOY_RUNNER` variable exists (D8). The token request or the runner API call then fails with the `gh` error; the README lists the requirement.
- [The runner self-updates outside the CLI's control] → Accepted by D7; the alternative stops deployments after 63 days.

## Migration Plan

- Existing projects: `catalyst pipeline --force` regenerates the workflow with the split jobs; without `runner`, deployments behave as today. Not regenerating keeps the old single-job workflow, which ignores `<ENV>_DEPLOY_RUNNER`.
- A VPN environment: declare `runner: true`, run `catalyst provision --env <env>`, regenerate the workflow, push.
- Rollback: set `runner: false` (or remove it) and run `provision`; the runner, its registration and the variable are removed, and the deploy jobs return to `ubuntu-latest`.

## Open Questions

- The exact `actions/runner` version and its sha256 per architecture are filled in when the pin is written (the latest release at implementation time).
