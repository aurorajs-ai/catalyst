## 1. Setup and measurements (before any dependent code)

- [x] 1.1 Run `pnpm --dir packages/cli install` in the worktree, then `pnpm cli:test`. Verify the existing suites are green before any change, and record the baseline in the task log (2026-10-16 baseline: 3918 passing, 0 failing; lint 0 errors, 109 warnings)
- [x] 1.2 Resolve owner question Q2 (public server, domain and GitHub repository for the end-to-end run; Q1 is decided, option b). Verify that it is recorded as [DECIDED] under design.md Open Questions
- [x] 1.3 M1 (API session) on a Multipass Ubuntu 24.04 VM provisioned by the built CLI of delivery 1. Enable `is_api_enabled` through `psql`, create a token with tinker (`currentTeam` 0), call `GET /api/v1/teams/current` through `curl --config -` with the request on stdin over SSH, revoke the token by id, and time 30 sequential calls. Verify by recording each result under design.md Open Questions, and keep the raw responses as test fixtures outside the repository
- [x] 1.4 M3 (resources) on the same VM. Create, list and PATCH a project, an environment, PostgreSQL with a given password, Redis, and two docker image applications (domains, `ports_exposes`, health check, `autogenerate_domain: false`). Bulk-upsert, read and delete variables, including a `$` value and a multiline PEM with `is_literal`/`is_multiline`/`is_buildtime: false`. Probe the persistent-storage API of an application. Reboot and check the restart policy. Verify by recording the request/response shapes under design.md and saving them as fixtures
- [x] 1.5 M5 (images) on the laptop. Create a project with the built CLI (`catalyst new` + `catalyst add identity`), write draft Dockerfiles per design decision 8, and build both images. Measure `pnpm deploy --prod` under pnpm 12, the `.graphql` files needed at runtime, the frontend output directory, the image sizes, the `pm2-runtime start dist/src/main.js` listening line, `/api/health` 200 against a local Postgres, and the key files written with `0600`. Verify by recording the results under design.md
- [x] 1.6 M4 (registry) and M2 (deploy token). Push the 1.5 images to a private GHCR package. On the VM, run `docker login ghcr.io --password-stdin` with a classic PAT `read:packages` (record the accepted `--username`; check that a fine-grained token is refused), and confirm that a Coolify deploy of the private image pulls it. Then, with tokens `['deploy']` and `['deploy','read']`, check `POST /deploy`, `GET /deployments/{uuid}`, a refused PATCH, and the re-pull of a moved tag on redeploy. Verify by recording each result under design.md. Every check is recorded except one, not measured (2026-10-16): the fine-grained token refusal, none available; dropped by the orchestrator, because the guide and the code require a classic token
- [x] 1.7 M7 (deploy account and forced command) on the 1.3 VM, set up by hand per design decision 11:
  - the account with `/bin/sh`, then with `/usr/sbin/nologin`;
  - a root-owned `authorized_keys` with `restrict,command=…`;
  - a draft deploy script.
  Check each of these:
  - `ssh` with no command, `ssh … sh`, `ssh … 'backend; id'`, `ssh -L`, `ssh -R`, `ssh -A`, `scp` and `sftp` get no shell, no forward and no copy, and Coolify logs no call;
  - `nologin` prevents the forced command, and `/bin/sh` runs it;
  - `StrictModes` accepts the root-owned file;
  - the account reaches `localhost:8000` with the delivery-1 firewall active;
  - `ps -eo args` sampled during a deploy never shows the token;
  - `ssh-add -` accepts the `node:crypto` PKCS#8 ed25519 key on `ubuntu-latest` (via a scratch workflow).
  Verify by recording each result under design.md (M7). The `ubuntu-latest` `ssh-add -` check was measured in task 1.8 (2026-10-17)
- [x] 1.8 M7 from a real GitHub-hosted runner, on the Q2 public server provisioned by delivery 1 with the 1.7 account. A scratch workflow loads the key from a secret with `ssh-add -`, connects with strict host-key checking against a `known_hosts` variable, and runs the deploy command 10 times in a row. Verify that every run succeeds, that a changed host key is refused, and that `fail2ban-client status sshd` never lists the runner's IP. Record the results under design.md (M7) Also run the M9 (1.12) amd64 part on this server: Ubuntu 26.04 with the same links, if the owner's server runs it.
- [x] 1.9 M8 (generated domain, case 3) on the Q2 public server. Create a docker-image application with no `domains`, and record:
  - which parameter or field makes Coolify 4.4.6 generate the domain;
  - the exact shape and scheme of the generated domain;
  - the response or GET field that returns it;
  - whether it is stable across a redeploy and an unrelated PATCH;
  - whether Let's Encrypt issues a certificate for it.
  Verify by recording each result under design.md (M8). If the domain is not stable, stop and ask the owner before task 6.6 (design decision 3b)
- [ ] 1.10 (Not run: the owner supplied no IONOS zone; optional by definition.) (Optional evidence, only if the owner supplies an IONOS zone and API key.) Run `IonosDnsAdapter.upsertRecord` for an A record in that zone twice. Verify `created`, then `unchanged`, and record the result under design.md
- [x] 1.11 Domain change on the 1.3 VM. PATCH an existing docker-image application's `domains` to a new value, deploy it, and check whether the Traefik labels (`docker inspect`) and the proxy route follow the new domain. Verify by recording the result under design.md (M3 addendum). If they do not follow, apply design decision 3's port rule to domains in task 6.6
- [x] 1.12 M9 (Multipass part done 2026-10-16: every link passed, recorded under design.md M9; the amd64 run on the owner's server is pending and belongs to 1.8) (Ubuntu 26.04), first on a Multipass VM (`multipass launch 26.04`, listed as `26.04 resolute,lts`, arm64), then on the owner's amd64 server during 1.8. Run delivery 1's `provision`, a second `provision`, `provision audit` and a reboot, with the CLI's release check bypassed only in a scratch build, never committed. Measure each link of design M9. Verify by recording every result under design.md (M9). If Docker's installer or Coolify 4.4.6 refuses 26.04, stop and ask the owner before tasks 5.7 and 5.8

## 2. Declarations (config and resolver)

- [x] 2.1 RED: in `test/deploy/config.test.ts`, add tests that `loadConfig` parses `deployment.dns.provider` and `back.redis` per environment, and that a file without them still loads. Verify with the scoped mocha run that they fail
- [x] 2.2 GREEN: extend the raw and typed interfaces in `src/deploy/domain/config.ts`. Verify that the 2.1 tests pass and the `sheets` and `deploy` command tests stay green
- [x] 2.3 RED: in `test/deploy/deployment-resolver.test.ts`, cover the application validation for `coolify`:
  - missing `back`/`front` and an invalid environment name (`^[a-z][a-z0-9-]*$`), reported in one error;
  - `domain` optional on both targets;
  - an unknown `deployment.dns.provider`, rejected before any credential read, naming the key and `ionos`;
  - with `dns.provider: ionos`, a missing `dns_zone` on a target with a `domain` and a non-IPv4 `server.host`, both reported;
  - a `dns_zone` without a DNS provider, rejected before any credential read with `environments.prod.back.dns_zone is declared, but deployment.dns.provider is not. Declare deployment.dns.provider, or remove dns_zone.`;
  - `database.type: mysql` rejected, naming `postgresql`;
  - a non-boolean `redis`;
  - an invalid `project.repo`;
  - the lowercased image names;
  - one `CoolifyEnvironmentTarget` per environment, grouped under its server;
  - Plesk unaffected.

  Verify that the tests fail
- [x] 2.4 GREEN: implement the validation and `CoolifyEnvironmentTarget` in `src/deploy/domain/deployment-resolver.ts`. Verify that the 2.3 tests pass and the delivery-1 resolver tests stay green
- [x] 2.5 Update `aurora.example.yaml` with the commented Coolify application keys, including `deployment.dns.provider` and the optional `domain`/`dns_zone` semantics (design decision 1). Verify that a test loads the example through `loadConfig` + `resolveDeployment` without errors

## 3. Local inputs (secrets read before any remote action)

- [x] 3.1 RED: in `test/deploy/sops.test.ts`, add tests for `decryptToString`: the argv has no `--output`, `SOPS_AGE_KEY_FILE` is passed in the child env, stdout is returned, the `SOPS_AGE_KEY_FILE` → `<back.dir>/.keys/age.txt` resolution, and the error naming both locations when neither exists. Verify that the tests fail
- [x] 3.2 GREEN: implement `decryptToString` in `src/deploy/domain/sops.ts`, leaving `executeSops` unchanged. Verify that the 3.1 tests pass and the existing sops tests stay green
- [x] 3.3 RED: create `test/deploy/runtime-config.test.ts` for the runtime-configuration builder:
  - the union of decrypted and CLI-owned keys;
  - each collision (an OAuth content key always; `DATABASE_*` only with `back.database`; `REDIS_*` only with `back.redis: true`) as an error naming the key and the file;
  - an external database allowed without the declaration.

  Verify that the tests fail
- [x] 3.4 GREEN: implement `src/deploy/domain/runtime-config.ts`, and extract the OAuth read-or-generate logic from `plan-resolver.ts` into a shared function used by both providers. Verify that the 3.3 tests pass and the Plesk `plan-resolver` tests stay green
- [x] 3.5 RED: create `test/deploy/deploy-key.test.ts`. Cover:
  - the in-memory ed25519 pair serialized as unencrypted `openssh-key-v1` (1.7 result). The suite does not shell out to `ssh-keygen` today, so this is a fixture comparison: a committed fixture captured once with `ssh-keygen -y` and `-lf`, where a fixed seed must produce byte-equal private and public files and the same fingerprint;
  - the OpenSSH public line with comment `catalyst-deploy-<project>.<env>`;
  - the `SHA256:` fingerprint, checked against `ssh-keygen -lf` output for a fixture key;
  - the keep/rotate plan for every combination of server entry (present/absent), GitHub secret (present/absent) and fingerprint variable (equal/different/absent), where only all-present-and-equal keeps;
  - the `known_hosts` builder (`[host]:port` when the port is not 22);
  - nothing written to disk (no fs write in the module).

  Verify that the tests fail
- [x] 3.6 GREEN: implement `src/deploy/domain/deploy-key.ts` and `known-hosts.ts`. Verify that the 3.5 tests pass

## 4. GitHub adapter secret delivery

- [x] 4.1 RED: create `test/deploy/github-cicd.adapter.test.ts` with an injected runner. `setSecrets` passes the value only on stdin (never in argv); `setVariables` uses an argument array; `listSecretNames`/`listVariables` parse `gh … --json` output. Verify that the tests fail
- [x] 4.2 GREEN: change `src/deploy/adapters/github-cicd.adapter.ts` to `execFile` with argument arrays and stdin, and add the two list methods to `CiCdPort`. Verify that the 4.1 tests pass and the Plesk `DeployService` tests keep the same calls and order

## 5. Server layer: API enabled and deploy account

- [x] 5.1 Extend `ansible/coolify-server/roles/coolify/tasks/{facts,main}.yml` with the `is_api_enabled` fact, the change task and the check-mode report, following the auto-update triple. Verify that `ansible-playbook --syntax-check site.yml` passes in the pinned venv
- [x] 5.2 Write `roles/deploy/files/catalyst-deploy` (POSIX `sh`, design decision 11) and a test harness `ansible/coolify-server/roles/deploy/tests/catalyst-deploy.test.sh`. The harness runs the script with a fake `curl` on the PATH that records its argv and stdin, and fake token/apps files in a temp directory. Cover:
  - an unknown or extra word exits 2 with no `curl` call;
  - an invalid `$1` exits 2;
  - `backend` posts to `/deploy?uuid=<BACKEND_UUID>&force=true` and polls;
  - `finished` exits 0, while `failed`, a timeout and an HTTP error exit 1;
  - the token is never in `curl`'s argv and is in its stdin config.
  Write the harness first and see it fail against an empty script. Verify that it passes and that `sh -n` and `shellcheck` are clean
- [x] 5.3 RED: in `test/deploy/playbook-vars.test.ts`, add the `deploy_keys` variable (environment name + public line, no private material) and assert that no secret field is present. Verify that the tests fail
- [x] 5.4 GREEN: extend `src/deploy/domain/playbook-vars.ts`, and write `roles/deploy/tasks/main.yml` (tagged `deploy`, run after `coolify` in `site.yml`):
  - the account (system, locked password, `/bin/sh`, home `/var/lib/catalyst-deploy` `0700`, no sudo, not in `docker`);
  - the script installed `0755 root:root` in `/usr/local/lib/catalyst/`;
  - `.ssh/authorized_keys` owned by root, holding exactly the `deploy_keys` entries as `restrict,command="/usr/local/lib/catalyst/catalyst-deploy <project>.<env>" <key> catalyst-deploy-<project>.<env>`;
  - a check-mode report for any other line.
  Verify that the 5.3 tests pass and that `ansible-playbook --syntax-check site.yml` passes
- [x] 5.5 RED: in `test/deploy/coolify-platform.adapter.test.ts` and `provision.service.test.ts`, assert:
  - the service reads the current deploy entries before `ensurePlatform`;
  - `ensurePlatform` receives the kept public keys plus the rotated candidates;
  - `auditPlatform` receives the keys read from the server;
  - an unreadable entry file on a never-provisioned server counts as "no entries".
  Verify that the tests fail
- [x] 5.6 GREEN: implement the read of the deploy entries (a `RemoteShellPort.run` of `cat` on the root-owned file) and the vars wiring. Verify that the 5.5 tests pass and the delivery-1 adapter tests stay green
- [x] 5.7 RED: in `test/deploy/preflight.test.ts`, add a 26.04 probe that is accepted and a 25.10 probe that is refused, with an error naming 25.10 and listing 22.04, 24.04 and 26.04. Verify that the 26.04 case fails
- [x] 5.8 GREEN (only after 1.12 passes): add `26.04` to `SUPPORTED_RELEASES` in `src/deploy/domain/preflight.ts` and to `supported_ubuntu_releases` in `ansible/coolify-server/vars/pins.yml`. Update the target line in `ansible/README.md`, the guide's prerequisites in `packages/cli/README.md` and any release list in `packages/cli/CLAUDE.md`. Verify that the 5.7 tests pass and that `ansible-playbook --syntax-check site.yml` passes

## 6. Application port, curl transport and Coolify adapter

- [x] 6.1 Create `src/deploy/ports/application.port.ts` (`ensureApplications`, `ApplicationResult`) with the JSDoc secret contract. Verify that it compiles in the test run
- [x] 6.2 RED: create `test/deploy/curl-config.test.ts`. Escape `\`, `"` and newlines; handle a multiline PEM and a `$`; build the argv from constants plus a validated path; reject a path with shell metacharacters; parse the status code from the last line. Verify that the tests fail
- [x] 6.3 GREEN: implement `src/deploy/domain/curl-config.ts`. Verify that the 6.2 tests pass
- [x] 6.4 RED: create `test/deploy/coolify-token.test.ts` for the tinker command builders: create the session token (`currentTeam` 0, ability `root`), with success only when the last stdout line is `TOKEN=…` (an exit 0 without it is a failure), create the deploy token (abilities `['deploy','read']`) as one server-side pipe ending in `test -s <file> && echo CATALYST_OK`, with success only on that marker, built into `install -m 0400 -o catalyst-deploy … /var/lib/catalyst-deploy/<env>.token`, whose stdout is empty, and revoke by id. Parse the plain session token from stdout, and verify that no argv holds a token and that the deploy-token command returns no token. Verify that the tests fail
- [x] 6.5 GREEN: implement `src/deploy/domain/coolify-token.ts`. Verify that the 6.4 tests pass
- [x] 6.6 RED: create `test/deploy/coolify-desired-state.test.ts` from the M3 fixtures. Cover:
  - the request bodies for the project, environment, PostgreSQL (generated password only on create), the declared Redis, both applications (image `:<env>`; `https://<domain>` with `autogenerate_domain: false` when declared, and the 1.9 generation parameter when not; ports, health checks, `instant_deploy: false`) and the uploads volume;
  - the diff:
    - reads `fqdn` against the desired `domains`, and only `is_preview: false` variable rows;
    - yields no change for an equal resource (fixtures `m3-envs-get-*`), and a PATCH for one differing field;
    - deletes both rows (both uuids) of an undeclared key;
    - does not treat a trailing newline trimmed by Coolify as a difference;
  - a differing `ports_exposes` is an error naming the application and the remedy, never a PATCH;
  - database passwords are generated only on create and sent in the create body. On every run the desired `DATABASE_PASSWORD`/`REDIS_PASSWORD` are derived from the resource fixture (`postgres_password` from `m3-get-postgresql`; the password parsed from `internal_db_url` in `m3-get-redis`). A test asserts that an application variable differing from the resource is reported and PATCHed to the resource value, and that no code path reads the application's existing value as the source;
  - no bounded-context name and no secret in any item label.

  Verify that the tests fail
- [x] 6.7 GREEN: implement `src/deploy/domain/coolify-desired-state.ts` and `coolify-diff.ts`. Verify that the 6.6 tests pass
- [x] 6.8 RED: create `test/deploy/coolify-application.adapter.test.ts` with a fake `RemoteShellPort` and a fake `CiCdPort`. Assert:
  - the call order of design decision 3;
  - the session token is revoked on success and when any step throws;
  - `docker login` runs only with `CATALYST_GHCR_TOKEN`, with the token on stdin; without the variable and with no `ghcr.io` credential, the error names it;
  - a deploy token is issued only when the Coolify token or its server file is missing, older ones are revoked, and no token appears in any `CiCdPort` call or result;
  - the `<project>.<env>.apps` file is written only when it differs, with validated uuids;
  - for a rotated environment, the candidate private key reaches only `setSecrets` (`<ENV>_DEPLOY_SSH_KEY`), and `<ENV>_DEPLOY_SSH_KEY_FINGERPRINT` is set after it;
  - the host, port and `known_hosts` variables are set only when they differ;
  - a second run against the fixtures of an applied state reports zero items and calls no create, PATCH, `setSecrets` or `setVariables`;
  - `configChangedOnDeployed` is set when a deployed application's variables change.

  Verify that the tests fail
- [x] 6.9 GREEN: implement `src/deploy/adapters/coolify-application.adapter.ts`. Verify that the 6.8 tests pass

## 7. Provision service and command

- [x] 7.1 RED: in `test/deploy/provision.service.test.ts`, cover:
  - `ensureApplications` called per environment after the `ensurePlatform` of its server;
  - with a fake `DnsPort`: case 1 calls `upsertRecord({ type: 'A', value: server.host, zone })` once per target with a `domain`, before `ensureApplications`; cases 2 and 3 never call it; `unchanged` is not a changed item;
  - each application's public URL printed (the 1.9 field in case 3);
  - a failing environment stopping the run with the environment and server named;
  - the summary per layer;
  - the "applies at the next deploy" line;
  - local inputs failing before any remote call.

  Verify that the tests fail
- [x] 7.2 GREEN: change `src/deploy/services/provision.service.ts` and `createCoolifyAdapters()`/a `readCoolifyAppSecrets()` in `src/deploy/factories/adapter.factory.ts`, so that the composition root decrypts, reads the keys and the registry token, generates one candidate deploy pair per selected environment, and passes them to the adapter constructor. It builds `IonosDnsAdapter` (reading `IONOS_API_KEY`) only when `deployment.dns.provider: ionos` is declared, typed so that a missing wire is a compile error, and leaves `createAdapters` (Plesk) unchanged. Verify that the 7.1 tests pass and the delivery-1 service tests stay green
- [x] 7.3 RED: in `test/commands/provision/index.test.ts`, add the coolify cases: `gh` not authenticated fails before any remote action; a collision error exits non-zero with no adapter call; case 1 without `IONOS_API_KEY` exits non-zero naming it before any remote action; and case 2 never reads `IONOS_API_KEY`. Verify that the new cases fail and the Plesk cases keep their assertions
- [x] 7.4 GREEN: wire the command (`src/commands/provision/index.ts`), and update its description and examples. Verify that the 7.3 tests pass and `pnpm cli:test` (lint included) is green

## 8. Pipeline command and the `github/coolify` template set

- [x] 8.1 RED: create `test/commands/pipeline/index.test.ts`:
  - `github/coolify` writes the five files;
  - an existing destination makes the command write nothing and name every existing file;
  - `--force` overwrites;
  - templates resolve from `dist/templates/pipeline`.

  Verify that the tests fail
- [x] 8.2 GREEN: move the Plesk file to `src/templates/pipeline/github/plesk/.github/workflows/deploy.yml`, and change `src/commands/pipeline/index.ts` to the folder-copy rule and the `dist` path. Verify that the 8.1 copy-rule and overwrite tests pass
- [x] 8.3 Write `src/templates/pipeline/github/coolify/`:
  - `backend/Dockerfile` and `frontend/Dockerfile` with their `Dockerfile.dockerignore`, from the 1.5 measurements:
    - pinned bases and PM2;
    - in the backend runtime, `curl` pinned via `apt-get install --no-install-recommends`, with `/bin/sh` kept;
    - `/app/backend/logs/` owned by `node`;
    - the inline entrypoint, writing each key with a final newline;
    - the nginx config;
  - `.github/workflows/deploy.yml` (design decision 9): image push `:<sha>` and `:<env>`; last step `ssh-agent` + `ssh-add -` from the secret, `known_hosts` from the variable, `StrictHostKeyChecking=yes`, `BatchMode=yes`, `catalyst-deploy@host backend|frontend`.

  Verify that the 8.1 coolify test passes, and that `pnpm cli:build` followed by `npm pack --dry-run --ignore-scripts` in `packages/cli` lists `dist/templates/pipeline/github/coolify/.github/workflows/deploy.yml` and both Dockerfiles
- [x] 8.4 Search the template set for every bounded-context name in `backend/src/@app/*` and for `aurora-catalyst`. Verify that there is no match (AC4)

## 9. Documentation and skill pointer

- [x] 9.1 Write the "Deploy to Coolify" guide in `packages/cli/README.md`, following the spec's guide requirement:
  - prerequisites, including `.sops.yaml` and `age-keygen`, which the scaffold lacks;
  - the inline `aurora.yaml` block;
  - the env vars `CATALYST_GHCR_TOKEN`, `SOPS_AGE_KEY_FILE` and the delivery-1 ones;
  - the encrypted-file variables, including `LOGGER_ERROR_LOG_PATH`/`LOGGER_CONSOLE_LOG_PATH` under `/app/backend/logs/`;
  - the security notes: Coolify writes the runtime variables in clear to `/data/coolify/applications/<uuid>/.env`, readable by root and Coolify only;
  - the frontend environment file holding the backend's absolute public URL;
  - the three domain/DNS cases, including the case-3 order: `provision`, copy the printed URLs, `env encrypt`, `provision`, then `deploy`;
  - the command order;
  - deploy-key rotation (delete the secret, run `provision`);
  - the VPN known limit.

  Verify that every command in it is run in task 10.5
- [x] 9.2 Write `src/templates/pipeline/README.md`: what a set is, the layout rule, what belongs in a set and what does not, how to add one. Verify that `catalyst pipeline` does not copy it (covered by an 8.1 assertion)
- [x] 9.3 Update the "Provision Module" and "Deploy Module" sections of `packages/cli/CLAUDE.md` (the application layer, `ApplicationPort`, the curl transport, the secret contract, `CATALYST_GHCR_TOKEN`, the pipeline sets) and `packages/cli/ansible/README.md` (API enabled; the `deploy` role: account, what the forced command accepts, the server-held token, rotation, the VPN limit), in present state only. Verify that the paths they cite exist
- [x] 9.4 Point the `catalyst pipeline` and `catalyst provision` lines of `.claude/skills/catalyst-cli/SKILL.md` to the guide and the pipeline README. Regenerate the monorepo mirror with the packager and run `catalyst-update-skill-registry`. Verify that the mirror drift check and the registry are clean
- [x] 9.5 Update `packages/cli/notes/2026-06-18-coolify-multitarget-brainstorm.md`: delivery 2 status, the superseded "Dockerfile application with base directory" idea (D1/D3), and a pointer to this change. Regenerate the oclif docs (`oclif readme --multi`). Verify that `docs/pipeline.md` and `docs/provision.md` reflect the new descriptions
- [x] 9.6 A5, part 1 (packager): the mirror stores `.gitignore` and `.npmrc` without the dot through one table (`scripts/packager/lib/scaffold-dotfiles.mjs`), used by `monorepo.mjs`, `backend/application.mjs` and `frontend/application.mjs`. Tests first (`scaffold-dotfiles.test.mjs`, `scaffold-dotfiles-mirror.test.mjs`): 8 failed before the change; `pnpm test:packager` is 341/341 after it. Mirror regenerated with `node scripts/packager/publish.mjs`; `.husky/_/**` excluded from `copyMonorepo()` (it was hidden by the mirror's own `.gitignore`)
- [x] 9.7 A5, part 2 (copy): `copyDirRecursive` restores the dot through a two-entry table; `catalyst new` and every `catalyst add` path copy through it. Test first (`copy-dir-recursive-dotfiles.test.ts`): 2 of 3 failed before the change, 3/3 after. Verified on a real install: `npm pack`, `npm install --prefix <scratch> <tarball>`, `catalyst new`; the four dotted files exist and are identical to the repository originals, and no undotted copy is left
- [x] 9.8 A5, parts 3 and 4 (CI and docs): `scaffold-build-check.yml` installs the packed tarball under `$RUNNER_TEMP`, runs `new` and every `add` from it, and asserts `.gitignore` at the root, in `backend/` and in `frontend/`, and `.npmrc` at the root. `actionlint` reports nothing for it. The "Scaffold dotfiles" and CI/CD sections of `packages/cli/CLAUDE.md` describe both in present state

## 10. Real-server verification

The public-server runs (1.8, 1.9, 10.5) use the owner's Ubuntu 26.04 amd64 server; the Multipass runs keep 24.04 unless stated.

- [x] 10.1 On a Multipass VM provisioned by delivery 1, with a `catalyst new` + `catalyst add identity` project declaring `back.redis: true`, run `catalyst provision` (built CLI). Verify that:
  - it exits zero;
  - the Coolify resources of spec "Provision creates the application layer" exist;
  - the deploy account, its entry and the `0400` token file exist;
  - the GitHub secret and variables are set;
  - the session token no longer authenticates afterwards.
- [x] 10.2 Run `catalyst provision` again. Verify zero changed items for both layers, no new deploy token or key, no GitHub secret or variable rewritten, and no container restart (start times unchanged). Then delete `<ENV>_DEPLOY_SSH_KEY` and run again. Verify that the key rotates and the old private key no longer logs in. Then append an unrestricted key line by hand. Verify that `provision audit` reports it and `provision` removes it. Then change one encrypted value. Verify that exactly one variable is reported, along with the "applies at the next deploy" line
- [x] 10.3 Negative checks:
  - a `DATABASE_HOST` in the encrypted file;
  - a missing age key;
  - `CATALYST_GHCR_TOKEN` unset on a fresh VM;
  - `back.database.type: mysql`;
  - `deployment.dns.provider: cloudflare` (stops before any credential read);
  - case 1 without `IONOS_API_KEY`;
  - a `dns_zone` without a DNS provider (exits non-zero with the `dns_zone` error before any credential read);
  - an environment without `back.redis` (no Redis, no `REDIS_*`).

  Verify that each fails before any remote action, or behaves per its scenario. During a full run, sample `ps -eo args` on the laptop and the VM and `grep` `aurora-deploy.log` and the console output for every secret value. Verify that there are 0 occurrences (AC3)
- [x] 10.4 Deploy the 1.5 images to the VM through the forced command (`ssh -i <deploy key> catalyst-deploy@vm backend` and `frontend`). Verify the AC2 evidence: the backend log shows PM2's `App [main:0] online` followed by `[NestApplication] Nest application successfully started` (the scaffold prints no port line), `/api/health` answers 200, and Coolify's health check passes. Also verify that the generated Redis password authenticates: the backend connects, or `redis-cli AUTH` with the app's `REDIS_PASSWORD` succeeds. Reboot the VM. Verify that frontend, backend, PostgreSQL and Redis run again by themselves and that `provision audit` is clean (AC1). Record the times in design.md
- [x] 10.5 On the Q2 public server, with no declared domain (case 3, so no owned domain is needed) and a throwaway GitHub repository, following only the 9.1 guide from an empty directory: `catalyst new`, `catalyst add identity`, `catalyst pipeline` (coolify), `catalyst env encrypt`, `catalyst provision`, `catalyst deploy --env <env>`. Verify that: Evidence (2026-10-17, design.md "Public-server run, task 10.5" and its re-run): workflow green, AC1/AC2/AC3 measured; the two guide gaps of the re-run were measured working and are documented in 56ce078a6
  - the workflow run succeeds from a GitHub-hosted runner, and the runner's IP is not banned by fail2ban;
  - the frontend loads at its printed public URL (with a certificate if 1.9 showed one);
  - an `identity` login succeeds against the backend's public URL;
  - port 8000 is closed from outside, and the dashboard is reachable only through the printed SSH tunnel;
  - a deployment whose health check fails makes the workflow run fail;
  - no step outside the guide was needed (AC5).

  Record any guide fix as an edit to 9.1 and repeat. Optional evidence, only with an owner-supplied IONOS zone: repeat with declared domains and `deployment.dns.provider: ionos` (case 1). Verify that the A records exist, that both domains serve with Let's Encrypt certificates, and that a second `provision` reports the records unchanged

## 11. Closing gates

- [x] 11.1 SPEC CONFORMITY (fresh context, read-only verifier, not the implementer): walk every requirement and scenario in `specs/cli-app-deployment/spec.md` and `specs/cli-server-provisioning/spec.md`, and classify each one as implemented, partial or missing, with file:line and the covering test or the task 10 evidence. Verify that no item is partial or missing (any such item goes back to its implementation task first) Evidence (2026-10-17): 51 PRESENT, 7 PARTIAL, 0 ABSENT; the PARTIALs were fixed (126670435, d18145c75) or measured in the final server run (design.md "Final run [MEASURED]": case-2 TLS, JWKS, uploads, path filter, the final guide end to end).
- [x] 11.2 `/security-review` over the change's diff in fresh context. It covers: Evidence (2026-10-17): one Low finding (the deploy key in the job env), fixed in 260f8ca4f with a test; every other secret path clean.
  - the token lifecycle and the server-held deploy token file;
  - the curl config on stdin;
  - the deploy account, the `authorized_keys` options and the forced-command script (argument allowlist, no token in argv);
  - the in-memory deploy key, its rotation, and the strict host-key checking in the workflow;
  - the GitHub adapter;
  - `docker login`;
  - the decrypted values in memory;
  - the entrypoint key files;
  - the workflow permissions. Verify that every confirmed finding is fixed and that `pnpm cli:test` is green afterwards
- [x] 11.3 `judgment-day` (two blind judges, orchestrator-verified findings, one scoped re-judge) plus `/code-review high`, since the diff touches `packages/`. Verify that every verified finding is fixed and that the re-judge is clean Evidence (2026-10-17): round 1 (two judges + /code-review high) found 5 real items, fixed in 8e7c9fc4e, 692bdafa4 and 95a02cade (with the owner's multi-project decision); rounds 2-4 re-judged the deltas (070e49087, ed0082fda); final verdict JUDGMENT: APPROVED. Theoretical items recorded as INFO: the JSON.parse fragment, duplicate hand-edited entries, the old env-only token and files after migration, child-env tests for the other three spawns.
- [x] 11.4 Tick the T-160.2 acceptance criteria with their evidence in the task log (criterion 1 with the text "PostgreSQL y, si el YAML lo declara, Redis", per D5), and open the PR to the parent branch `task/T-160`. Verify that `pnpm cli:test` is green on the final commit Evidence: pnpm cli:test 4248 passing, 0 failing, 0 lint errors on ed0082fda.
