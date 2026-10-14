## 1. Setup and spike

- [x] 1.1 Run `pnpm --dir packages/cli install` in the worktree, then `pnpm cli:test`. Verify the existing suites are green before any change (baseline recorded in the task log)
- [x] 1.2 Spike on a disposable Ubuntu 22.04 VM and a 24.04 VM. Install `ansible-core` 2.17.x in a venv plus `community.general` through `ansible-galaxy`, and record the exact pinned versions and the bootstrap time. Confirm that the stdin left over after `sudo -S -p ''` reaches the wrapped command, and that `install.sh` run through `sudo` authorizes Coolify's key for `root`. Verify by recording each result under design.md Open Questions (answered or fallback chosen)

## 2. Deployment declaration (config)

- [x] 2.1 RED: in `test/deploy/config.test.ts`, add tests that `loadConfig` parses `deployment` (`provider`, `host.automatic_reboot`, `host.docker_address_pool`, `coolify.version`, `coolify.admin`) and `server.ssh` (root and per-environment), and still loads a file without them. Verify with the scoped mocha run that they fail
- [x] 2.2 GREEN: extend the raw/typed interfaces and parsing in `src/deploy/domain/config.ts`. Verify the 2.1 tests pass and the `sheets` command tests stay green
- [x] 2.3 RED: create `test/deploy/deployment-resolver.test.ts` for `resolveDeployment`. Cover a missing/unknown provider (names `deployment.provider`, `plesk`, `coolify`), all missing Coolify keys reported in one error, `latest` rejected, a malformed time/CIDR, the `ssh.port` default 22, `.ppk` detection by the `PuTTY-User-Key-File` header with the `puttygen … -O private-openssh -o ….pem` hint, `~` expansion, and server de-duplication by `host:port`. Verify the tests fail
- [x] 2.4 GREEN: implement `src/deploy/domain/deployment-resolver.ts`. Verify the 2.3 tests pass
- [x] 2.5 RED: add tests for the admin-password rules (8+ characters, upper, lower, digit, symbol; error names `CATALYST_COOLIFY_ADMIN_PASSWORD` and the unmet rule). Verify the tests fail
- [x] 2.6 GREEN: implement the password validator in the domain. Verify the 2.5 tests pass
- [x] 2.7 Update `aurora.example.yaml` with the commented `deployment` and `server.ssh` blocks (design §1). Verify that a test loads the example file through `loadConfig` + `resolveDeployment` without errors

## 3. Remote shell port and OpenSSH adapter

- [x] 3.1 Create `src/deploy/ports/remote-shell.port.ts` (`run`, `upload`) with JSDoc stating the secret contract (stdin only, never argv/logs). Verify it compiles under `tsc` in the test run
- [x] 3.2 RED: create `test/deploy/ssh-args.test.ts` for the argv builder and the remote-quoting function. Cover `BatchMode=yes`, `IdentitiesOnly=yes`, `PreferredAuthentications=publickey`, `PasswordAuthentication=no`, `StrictHostKeyChecking=accept-new`, `-i`/`-p`, quoting of spaces/quotes/`$`/`;`, and the assertion that no secret passed to `run` ever appears in the argv. Verify the tests fail
- [x] 3.3 GREEN: implement the pure builders and `src/deploy/adapters/openssh-remote-shell.adapter.ts` (`spawn` with argument arrays; stdin written then closed; timeout; maps a changed host key and an agent/passphrase failure to explicit errors that suggest `ssh-add`). Verify the 3.2 tests pass

## 4. Playbook bundle (`packages/cli/ansible/coolify-server/`)

- [x] 4.1 Create `requirements.txt` and `requirements.yml` with the versions pinned in 1.2, and the stdin wrapper that reads the sudo password line and the secrets JSON into the playbook environment. Verify the wrapper writes nothing to disk with `bash -n` and a review against design §3
- [x] 4.2 Write `site.yml` and the roles `preflight`, `packages`, `ssh`, `fail2ban`, `firewall` and `docker`/`coolify` (design §4; `no_log: true` on every task that reads a secret; `ufw-docker` fetched at the pinned tag with its checksum verified; in `coolify`, the root-user and registration facts, the `.env` recovery path when the root user is absent, and the admin assertion, all per design §4). Verify `ansible-playbook --syntax-check site.yml` passes inside the 1.2 venv
- [x] 4.3 Add `ansible` to `package.json#files`. Verify `npm pack --dry-run` in `packages/cli` lists `ansible/coolify-server/site.yml` and the requirements files
- [x] 4.4 RED: create `test/deploy/playbook-vars.test.ts` for the vars builder (exact keys from `CoolifyServerTarget`, no secret field present) and a test that resolves the shipped bundle path from the package root. Verify the tests fail
- [x] 4.5 GREEN: implement the vars builder and the bundle-path resolver. Verify the 4.4 tests pass

## 5. Platform port, Coolify adapter and parsers

- [x] 5.1 Create `src/deploy/ports/platform.port.ts` (`ensurePlatform`, `auditPlatform`, `PlatformResult`, `PlatformAudit`) with JSDoc. Verify it compiles in the test run
- [x] 5.2 RED: create `test/deploy/preflight.test.ts` for the parser of `/etc/os-release`, `nproc`, `MemTotal`, `df` and `sudo -n` (22.04/24.04 accepted, 20.04/23.10 rejected with the detected and supported releases, the resource minimums, sudo needing a password with no `CATALYST_SUDO_PASSWORD` set). Verify the tests fail
- [x] 5.3 GREEN: implement the preflight parser. Verify the 5.2 tests pass
- [x] 5.4 RED: create `test/deploy/ansible-recap.test.ts` from captured real outputs (fixtures from the 1.2 VM): a clean run, a run with changes, a check-mode run with drift, and a failed run. Assert that the changed/drifted task names and the `changed`/`failed` counts are extracted. Verify the tests fail
- [x] 5.5 GREEN: implement the recap parser. Verify the 5.4 tests pass
- [x] 5.6 RED: create `test/deploy/coolify-platform.adapter.test.ts` with a fake `RemoteShellPort`. Assert the order preflight → upload → bootstrap → run, that `flock -n` and `-c local -i localhost,` are present, that `--check --diff` is used only in audit, that secrets go only to stdin (the admin password only when the preflight reports the root user absent; the preflight reads it through `docker exec coolify-db psql` only when that container exists), that the temporary directory is removed even on failure, and that a busy lock maps to the "another run in progress" error. Verify the tests fail
- [x] 5.7 GREEN: implement `src/deploy/adapters/coolify-platform.adapter.ts`. Verify the 5.6 tests pass
- [x] 5.8 RED: in `test/deploy/coolify-platform.adapter.test.ts`, assert that `auditPlatform` never runs the bootstrap (no `apt`, no `python3 -m venv`, no `pip`, no `ansible-galaxy`), that it checks the venv `/opt/catalyst/ansible/<requirements-hash>` exists before the run, and that a missing venv fails before `ansible-playbook` with the message from design §3 (two causes, `catalyst provision`) and still removes the temporary directory. Verify the tests fail
- [x] 5.9 GREEN: change `auditPlatform` in `src/deploy/adapters/coolify-platform.adapter.ts`. Verify the 5.8 tests pass and the 5.6 tests stay green

## 6. Provision service and commands

- [x] 6.1 RED: create `test/deploy/port-probe.test.ts` for the probe verdict with an injectable `TcpProbe` (22 must be open; 8000/6001/6002 must be closed; a timeout counts as closed; every violation is named) and for the tunnel-command formatter (forwards 8000/6001/6002, `-i`, `-p`, `user@host`). Verify the tests fail
- [x] 6.2 GREEN: implement the probe verdict, the default `node:net` `TcpProbe` and the tunnel formatter. Verify the 6.1 tests pass
- [x] 6.3 RED: create `test/deploy/provision.service.test.ts` with fake ports. Cover one `ensurePlatform` per de-duplicated server, the fresh-connection access re-check after an SSH change, the tunnel command printed per server, a failure stopping with a non-zero result naming the server, the admin email domain check through an injected lookup (no record, null MX `0 .` and a valid domain; skipped when `CATALYST_COOLIFY_ADMIN_PASSWORD` is not set; runs before any remote call), and the audit combining playbook drift and probe violations (zero only when both are clean). Verify the tests fail
- [x] 6.4 GREEN: implement `src/deploy/services/provision.service.ts` and `createCoolifyAdapters()` in `src/deploy/factories/adapter.factory.ts`, leaving `createAdapters` unchanged. Verify the 6.3 tests pass
- [x] 6.5 RED: in `test/commands/provision/index.test.ts`, add cases for a missing provider (non-zero exit, no adapter created) and `plesk` taking the existing path. Add the `deployment.provider: plesk` fixture where the existing Plesk tests need it. Verify the new cases fail and the existing ones keep their assertions
- [x] 6.6 GREEN: resolve the provider once in `src/commands/provision/index.ts` and branch to `DeployService` (plesk) or `ProvisionService` (coolify). Verify the 6.5 tests pass and every Plesk suite (`plan-resolver`, `plan-builder`, `config`, `sops`, `trigger`) is green
- [x] 6.7 RED: create `test/commands/provision/audit.test.ts` (rejects provider `plesk` with an explicit "audit supports coolify" message; non-zero exit on drift or probe violation; zero when clean). Verify the tests fail
- [x] 6.8 GREEN: implement `src/commands/provision/audit.ts` (description and examples for the oclif docs). Verify the 6.7 tests pass and `pnpm cli:test` (including lint) is green

## 7. Documentation and skill pointer

- [x] 7.1 Write `packages/cli/ansible/README.md`: what belongs in the directory and what does not, the pinned versions and how to bump them, the secret contract, the prerequisites (outbound internet, Ubuntu 22.04/24.04, minimum resources, `.pem` key, `puttygen` conversion, `ssh-agent` for passphrases, VPN out of scope), the SSH-tunnel dashboard access, the reboot window, recovery through the provider console, and how to verify on a VM. Verify every command in it was run in task 8
- [x] 7.2 Update the "Provision Module" section of `packages/cli/CLAUDE.md` (provider resolution, the new ports and adapters, `provision audit`, the env vars `CATALYST_SUDO_PASSWORD`/`CATALYST_COOLIFY_ADMIN_PASSWORD`), present state only. Verify the paths it cites exist
- [x] 7.3 Add a pointer to `packages/cli/ansible/README.md` and to `catalyst provision audit` in `.claude/skills/catalyst-cli/SKILL.md` (Other commands). Regenerate the monorepo mirror with the packager and run `catalyst-update-skill-registry`. Verify the mirror drift check and the registry are clean
- [x] 7.4 Update `packages/cli/notes/2026-06-18-coolify-multitarget-brainstorm.md`: status, P1/P2 answered (three deliveries; hardening applied by the CLI), and a pointer to this change. Verify the note no longer lists P1/P2 as open
- [x] 7.5 Regenerate the oclif command docs (`oclif readme --multi` inside `packages/cli`). Verify `packages/cli/docs/provision.md` shows `provision audit`

## 8. Real VM verification

- [x] 8.1 On a fresh disposable Ubuntu 24.04 VM, reachable only by a `.pem` key, with a test `aurora.yaml`, run `catalyst provision` (built CLI). Verify that it exits zero, prints the tunnel command, and that the dashboard loads through the tunnel with the declared admin account
- [x] 8.2 Run `catalyst provision audit`. Verify that it exits zero with no drift and that the probe reports 22 open and 8000/6001/6002 closed
- [x] 8.3 Run `catalyst provision` again. Verify the run reports zero changed items and that `/data/coolify/source/.env` `APP_KEY` is unchanged (hash before/after)
- [x] 8.4 Drift checks: set `PasswordAuthentication yes` by hand, then open 8000 with `ufw route allow`. Verify that the audit reports each one and exits non-zero, and that the server is untouched by the audit. Then run `provision` and verify the audit is clean again
- [x] 8.5 Negative checks: run two concurrent provisions (the second fails with "another run in progress"), declare a `.ppk` key (the `puttygen` hint is shown, no connection is made), and use a sudo user with `CATALYST_SUDO_PASSWORD`. Verify with `ps` on the laptop and the target during the run and with `grep` over `aurora-deploy.log` that no secret appears
- [x] 8.6 Reboot the VM. Verify that SSH is reachable, the Coolify containers are back, the firewall rules survive (audit clean), Coolify validates its localhost server, and the image tags match the declared version. Record the bootstrap and total run times in design.md
- [x] 8.7 Admin assertion: on a fresh VM, run `provision` with `CATALYST_COOLIFY_ADMIN_PASSWORD=Password1!` (passes the local rules, found in breach databases). Verify that it exits non-zero naming the two admin rules and that the dashboard registration is closed by the firewall (8000 unreachable from outside). Run it again with a strong password and verify that the root user exists, `is_registration_enabled` is `f` and the command exits zero

- [x] 8.8 Declared `ssh.port` other than 22: on a VM whose sshd listens only on 2222, `provision` exits zero, Coolify's host record uses 2222, its proxy starts, 80 and 443 answer from outside, 22 is closed, a second run reports zero items, and a hand-reset record is reported by the audit and fixed by `provision`. Verified on a VM; recorded in design.md

## 9. Closing gates

- [x] 9.1 SPEC CONFORMITY (fresh context, read-only verifier, not the implementer): walk every requirement and scenario in `specs/cli-server-provisioning/spec.md` and classify each one as implemented, partial or missing, with file:line and the covering test or the task 8 evidence. Verify that no item is partial or missing (any such item goes back to its implementation task first)
- [x] 9.2 `/security-review` over the change's diff in fresh context (SSH execution, secrets on stdin, firewall, sshd hardening, downloaded scripts and checksums). Verify that every confirmed finding is fixed and that `pnpm cli:test` is green afterwards
- [ ] 9.3 `judgment-day` (two blind judges, orchestrator-verified findings, one scoped re-judge) plus `/code-review high`, since the diff touches `packages/`. Verify that every verified finding is fixed and that the re-judge is clean
- [ ] 9.4 Tick the T-160 delivery-1 evidence in the task log and open the PR to `main`. Verify `pnpm cli:test` is green on the final commit
