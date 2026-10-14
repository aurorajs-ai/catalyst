## Context

See `proposal.md` (Why, Architectural artifacts) for the motivation, and `specs/cli-server-provisioning/spec.md` for the required behavior. The current state that shapes the approach:

- `packages/cli/src/deploy/` is hexagonal: ports `hosting`, `dns`, `cicd`, `ssh` and `logger`. `HostingPort` (`ports/hosting.port.ts`) is Plesk-shaped. `services/deploy.service.ts:51-115` hard-codes the Plesk sequence and its labels. `factories/adapter.factory.ts` returns fixed Plesk/IONOS/GitHub adapters. `domain/credentials.ts` requires `PLESK_*`/`IONOS_*`.
- `domain/config.ts#loadConfig` is shared by `provision` and the four `sheets` commands. It parses `project`, `server{host,plan}`, `environments` and `sheets`, and has no provider key.
- The only remote execution is the private `execSsh` in `adapters/plesk-hosting.adapter.ts:336-342`: a double-quoted string run through `execSync`, with `StrictHostKeyChecking=no`, no escaping, no stdin and no upload.
- Domain code already uses injectable runners for side effects (`domain/sops.ts`, `domain/trigger.ts` with `GitRunner`). Tests are mocha + chai, run with `pnpm cli:test` (`posttest` runs lint).
- `package.json#files` ships `bin`, `dist` and `oclif.manifest.json`. `build` copies only `src/templates` into `dist`.
- Coolify facts measured on `install.sh` (fetched 2026-10-13; latest release tag `v4.4.6`):
  - The first positional argument pins the version (`LATEST_VERSION=$1`, lines 529-532).
  - `AUTOUPDATE=false` is persisted to `.env` (lines 1047-1048).
  - `ROOT_USERNAME`/`ROOT_USER_EMAIL`/`ROOT_USER_PASSWORD` are written in clear to `/data/coolify/source/.env`, and only when all three are set (lines 1035-1039).
  - Docker networks default to the pool `10.0.0.0/8`, size 24 (lines 276-277).
  - On first install it generates a key and appends it to `~/.ssh/authorized_keys` of `$USER` (`CURRENT_USER=$USER`, lines 25 and 1073-1093). It only warns when `PermitRootLogin` is not `yes`/`prohibit-password`/`without-password` (lines 665-671).
  - `install.sh` is also available pinned per tag at `raw.githubusercontent.com/coollabsio/coolify/<tag>/scripts/install.sh` (HTTP 200 for `v4.4.6`).
- Coolify docs (`knowledge-base/server/non-root-user`) call a non-root SSH user **experimental**. That user needs `NOPASSWD: ALL` sudo, and the docs warn that it "still has root-level access".
- `ufw-docker` (GPL-3.0) by default trusts all RFC 1918 ranges in `DOCKER-USER`. `install --docker-subnets <cidr…>` narrows the trust to the given subnets. Latest tag: `251123`.

## Goals / Non-Goals

**Goals:**
- Introduce the provider seam (resolved once per run) and the platform intent, while leaving the Plesk path byte-for-byte unchanged in behavior.
- Keep every decision that can be expressed as a declaration in `aurora.yaml`. Keep every engine-internal pin (the `ansible-core` version, the collections, the `ufw-docker` tag) in versioned files beside the playbook.
- Make the TypeScript side fully unit-testable with fakes. The playbook is verified on a real disposable VM.

**Non-Goals:**
- Re-expressing the rest of `HostingPort` (`ensureApplication`, `ensureDatabase`, `ensureRouting`, `registerDeployTrigger`). That is delivery 2.
- Migrating the Plesk adapter's `execSsh` to the new remote-shell port.
- Molecule or other containerized playbook test harnesses. No incident justifies them yet.
- Windows-specific handling beyond requiring the OpenSSH client (`ssh`, `scp`) on PATH.

## Decisions

### 1. Configuration shape
```yaml
deployment:
  provider: coolify              # plesk | coolify — required by provision/audit
  host:
    automatic_reboot: "04:00"    # HH:MM | false — required
    docker_address_pool: 172.30.0.0/16  # required; trusted by the firewall
  coolify:
    version: "4.4.6"             # exact, required
    admin:
      username: admin
      email: ops@example.com
server:
  host: 203.0.113.10
  plan: "Default Domain"         # plesk only
  ssh:
    user: root
    private_key: ~/.ssh/project.pem
    port: 22                     # the only defaulted key
environments:
  prod:
    server: { host: …, ssh: { … } } # per-env override, as today
```
- `loadConfig` parses `deployment` and `server.ssh` into optional typed fields and never fails on their absence, so `sheets` keeps working.
- A new pure function, `resolveDeployment(config, envNames)`, validates them for `provision`/`provision audit`. It returns either the Plesk plan inputs or a list of `CoolifyServerTarget`s, and it collects every error into one message.
- Servers are de-duplicated by `host:port` across the selected environments. Two environments on one server provision once.
- **Alternatives**: a `coolify:` top-level key (rejected: a second provider would add another top-level key). A provider per environment (rejected in brainstorm D4). Defaulting the provider to `plesk` when absent (rejected: golden rule 1, so the CLI infers nothing). The cost is the BREAKING one-line edit for Plesk projects, announced by an explicit error.
- `admin.password` is not in YAML. It comes from `CATALYST_COOLIFY_ADMIN_PASSWORD`, and the sudo password from `CATALYST_SUDO_PASSWORD`. Both can come from the shell or the `.env` the commands already load through `dotenv/config`. This follows the existing convention: secrets in env vars, shape in YAML.

### 2. Provider resolution and ports
- The provider is read once in the command. For `plesk`, the command keeps calling the current `createAdapters` + `DeployService` unchanged.
- For `coolify`, a new composition function `createCoolifyAdapters()` wires `PlatformPort` → `CoolifyPlatformAdapter(RemoteShellPort, LoggerPort)`.
- **`PlatformPort`** (intent level): `ensurePlatform(target): Promise<PlatformResult>` and `auditPlatform(target): Promise<PlatformAudit>`. `PlatformResult`/`PlatformAudit` carry per-item `changed`/`drifted` lists. The service never sees Ansible.
- **`RemoteShellPort`**: `run({ argv, stdin?, timeoutMs }) → { exitCode, stdout, stderr }` and `upload({ localDir, remoteDir })`. The OpenSSH adapter calls `spawn('ssh', [...])`/`spawn('scp', [...])` with argument arrays. The fixed options are `BatchMode=yes`, `IdentitiesOnly=yes`, `PreferredAuthentications=publickey`, `PasswordAuthentication=no`, `StrictHostKeyChecking=accept-new` and `-i <key> -p <port>`. Because only publickey is offered, every successful connection proves key login (spec "Key-only SSH…").
- The remote command string is built by one quoting function, tested on its own, because `ssh` concatenates its remote arguments into a shell line on the server. Only CLI-controlled constants and validated values (versions, CIDRs, times) reach it. Secrets never do.
- A `ProvisionService` (new, beside `DeployService`) orchestrates the server loop, the logging and the summary, and prints the tunnel command.
- **Alternatives**: methods on `HostingPort` (rejected: Plesk would implement no-ops). `ssh2`/`node-ssh` (rejected: a new dependency, and its own key parsing would diverge from what `ssh` accepts; the system client is already a prerequisite for the Plesk path).
- **Harness rules**: no active HR governs `packages/cli/**` (see the proposal). The port/adapter split mirrors the existing `src/deploy/` convention.

### 3. Engine: Ansible on the target, local mode
The run sequence for one server (each step is one `RemoteShellPort.run` unless noted):
1. **Preflight probe** (read-only): `/etc/os-release`, `nproc`, `MemTotal`, `df` on `/`, plus `sudo -n true` to learn whether sudo needs a password. Parsed by a pure domain function. Failure stops before any change.
2. **Upload**: `scp -r` the shipped `ansible/coolify-server/` bundle to a fresh `mktemp -d` directory, removed at the end of the run.
3. **Bootstrap** (idempotent): create the venv `/opt/catalyst/ansible/<requirements-hash>` with `python3 -m venv`. Install `requirements.txt` (`ansible-core==<pinned>`) with pip and `requirements.yml` (`community.general` pinned, for the `ufw` module) with `ansible-galaxy`. Skipped when the hash directory exists. `python3-venv` is installed through apt first when missing.
4. **Run**: `sudo -S -p '' flock -n /run/lock/catalyst-provision.lock <venv>/bin/ansible-playbook -c local -i localhost, site.yml`, with the variables passed as `-e '<json>'` in the argument list. The JSON holds only non-secret declarations, generated by a pure function from `CoolifyServerTarget`, so no local temporary file is needed.
   - Secrets travel on stdin. The first line is the sudo password (only when supplied). The rest is a JSON object that a small wrapper in the bundle reads into the playbook's environment, where tasks access it with `lookup('env', …)` under `no_log: true`.
   - `flock -n` makes a concurrent run fail fast (spec "Concurrent runs").
   - The whole playbook runs as root, so there is no Ansible `become` and no second password channel.
5. **Verify access** (laptop side): after a run that changed the SSH item, open a fresh connection (`true`) before reporting success.

- The audit runs steps 1, 2 and 4 with `--check --diff`, and never step 3. When the venv `/opt/catalyst/ansible/<requirements-hash>` does not exist, the audit fails before step 4. The message states the two possible causes: the server was never provisioned, or it was provisioned by a CLI version with different pinned versions. In both cases it tells the developer to run `catalyst provision`. Owner decision 2026-10-14: the audit must not install packages or create the venv. Its only write is the temporary bundle directory, removed at the end. The cost is that after a CLI upgrade that changes the pins, the audit fails until the next `provision`.
- The audit uses the default callback with `ANSIBLE_DISPLAY_OK_HOSTS=false` and `ANSIBLE_DISPLAY_SKIPPED_HOSTS=false`, so the output lists only changed/failed tasks and their diffs. A pure parser reads the `PLAY RECAP` (`changed=N failed=N`) and the changed task names into a `PlatformAudit`.
- **Alternatives**: bash scripts (rejected: idempotency and drift written by hand). Ansible on the laptop (rejected: Python + Ansible installed locally, WSL on Windows). cloud-init (rejected: first boot only, provider-dependent, and its docs advise against re-running it on production). apt `ansible-core` (rejected: 2.16 on 24.04 vs 2.12 on 22.04 breaks "all servers identical"). The `json` callback (rejected: it lives in `ansible.posix`, one more collection, for data the recap already gives).

### 4. Playbook contents (`packages/cli/ansible/coolify-server/`)
One role per concern, tagged, in this order:
- **`preflight`**: asserts the release (`22.04` | `24.04`), CPU, RAM and disk. This repeats step 1 on purpose: the laptop step fails early with a friendly message, and the playbook assert keeps the bundle safe when run by hand. Ubuntu 20.04 is excluded although Coolify supports it: its standard security support ended in 2025, so `unattended-upgrades` would install nothing without Ubuntu Pro.
- **`packages`**: `apt upgrade` (`dist`), plus `unattended-upgrades` with `50unattended-upgrades` settings for the Ubuntu default security origins and `20auto-upgrades` with a daily run. `Automatic-Reboot` and `Automatic-Reboot-Time` follow `automatic_reboot`.
- **`ssh`**: writes `/etc/ssh/sshd_config.d/00-catalyst.conf` with `PasswordAuthentication no`, `KbdInteractiveAuthentication no` and `PermitRootLogin prohibit-password`. The `00-` prefix matters: sshd keeps the first value it reads, and some cloud images ship `50-cloud-init.conf` with `PasswordAuthentication yes`. The handler validates with `sshd -t` and then reloads `ssh`. Any validation failure aborts before the reload.
- **`fail2ban`**: package + `/etc/fail2ban/jail.d/catalyst-sshd.local` with `enabled = true` and the upstream defaults written out explicitly (`bantime 10m`, `findtime 10m`, `maxretry 5`), so the audit can detect a change.
- **`firewall`**: `ufw default deny incoming`, `allow <ssh_port>/tcp` (the declared `server.ssh.port`, passed to the playbook as `ssh_port`), then `ufw enable`, in that order, so the SSH session survives. Then `ufw-docker` is downloaded at the pinned tag and its checksum verified, and `ufw-docker install --docker-subnets <docker_address_pool>` is run. Finally a block in `/etc/ufw/after.rules`, after the `ufw-docker` block and without redeclaring the chain (redeclaring `DOCKER-USER` flushes the `ufw-docker` rules, measured), inserts at the top of `DOCKER-USER` `-p tcp -m conntrack --ctorigdstport 80|443 --ctdir ORIGINAL -j RETURN`. `ufw route allow 80` was measured to match the container port after Docker's address translation, so a container published as `8081:80` was reachable from outside; the conntrack rules match the port the client asked for. The block is removed and written again whenever `ufw-docker install` rewrites `after.rules`, and check mode reports a missing or altered block as drift. The firewall then holds exactly the declared rules: a read-only fact (`check_mode: false`, `changed_when: false`) lists the user rules from `ufw show added` (measured on a provisioned VM: `ufw allow 22/tcp` only; the `ufw-docker` rules live in `after.rules` and do not appear), any other rule is reported as drift by the audit (the task name lists each rule) and `provision` deletes it. The declared list is `ufw_declared_rules` in the role defaults. `ufw-docker` needs the `docker` executable, so the `coolify` role installs Docker (the `get.docker.com` script `install.sh` itself uses) and includes the Docker part of this role before it runs `install.sh`.
- **`docker` / `coolify`**: `/etc/docker/daemon.json` `default-address-pools` gets `docker_address_pool`, and the same value goes to `install.sh` (`DOCKER_ADDRESS_POOL_BASE`). A read-only fact task (`check_mode: false`, `changed_when: false`) reads the installed version from the `coolify` container image tag.
  - A second read-only fact task reads the root user and the registration flag: `docker exec coolify-db psql -U coolify -d coolify -tAc "select count(*) from users where id = 0"` and `select is_registration_enabled from instance_settings`. It runs only when the `coolify-db` container exists.
  - When Coolify is absent or the version differs, `install.sh` is fetched from the version's GitHub tag and run with the version argument, `AUTOUPDATE=false`, and, only when the root user is absent, the three `ROOT_*` variables from the environment.
  - When Coolify is installed but the root user is absent (a previous seeder rejection), the role writes the three `ROOT_*` lines into `/data/coolify/source/.env` (`lineinfile`, `no_log: true`) and re-runs `install.sh` at the declared version. `install.sh` keeps existing `.env` values, so a corrected value reaches the seeder only through the file (spike 1.2). This is the only write to `.env` outside `install.sh`.
  - **Admin assertion.** After every install or re-run, the role re-reads both facts and fails when the root user is absent or registration is still enabled. The message names the two seeder rules (email domain with DNS records; password not in a breach database) and the command `docker logs coolify | grep RootUserSeeder`. `install.sh` exits 0 when the seeder rejects the admin (spike 1.2), so this assertion is the only way to see that failure. It is not a net over a visible failure. The same facts run in check mode, so `provision audit` reports a missing admin or open registration as drift.
  - In check mode a `debug` task with `changed_when: <would install>` makes the difference visible as drift.

The admin email domain is checked on the laptop before any remote action, where the mistake is born. `ProvisionService` resolves the domain of `deployment.coolify.admin.email` through an injected lookup (default `node:dns/promises`: MX, then A, then AAAA). It fails when no record exists or when the only MX is the null MX `0 .` (RFC 7505, published by `example.com`, the domain the seeder rejected in the spike). The check runs whenever `CATALYST_COOLIFY_ADMIN_PASSWORD` is set: whether the password is required is known only after connecting, and the variable is a laptop-side signal that costs one DNS lookup. The password breach rule is not checked on the laptop: it needs an external breach API, and the admin assertion already reports it.

### 5. Why the Docker address pool is declared (new, beyond D4)
`ufw-docker` trusts every private range by default, and Coolify's default pool is `10.0.0.0/8`. On a cloud VM inside a `10.x` virtual network, a neighbour VM would then reach Coolify's dashboard port through `DOCKER-USER`. That contradicts "assume the machine is directly exposed". Declaring a narrow pool and trusting only it closes the gap. It also avoids the routing overlap between Docker's `10.0.0.0/8` and the VNet. The example value is `172.30.0.0/16`.

**Alternative**: a CLI constant (rejected: golden rule 1, and the right value depends on the network the developer sits in).

### 6. Dashboard access in delivery 1: SSH tunnel
8000/6001/6002 are never opened. The CLI prints `ssh -N -i <key> -p <port> -L 8000:localhost:8000 -L 6001:localhost:6001 -L 6002:localhost:6002 <user>@<host>`. Connections from the host itself to a published port do not cross the `FORWARD`/`DOCKER-USER` chain, so the tunnel works with the firewall closed. This is verified on the VM (task 8). Delivery 2 adds a dashboard domain through Coolify, still without opening 8000.

**Alternative**: open 8000 restricted to the developer's IP (rejected: IPs change, and the rule becomes drift).

### 7. D8 proposals (for owner review)
- **Kernel-reboot window**: automatic reboot ON, at a declared time (example `04:00`, server local time), with `Automatic-Reboot-WithUsers true`. Rationale: security updates that need a reboot (kernel, libc) otherwise sit unapplied indefinitely. The containers have `restart: always`, so a nightly bounce costs about a minute of downtime at a known hour. `false` is available for servers whose owner reboots by hand. The key has no default, so the choice is always explicit.
- **Pinned Coolify version**: `deployment.coolify.version` is exact and required, and `AUTOUPDATE=false` is set on every install. Rationale: Coolify auto-updates independently per server, so two servers provisioned a week apart would differ. A version change is a reviewed YAML edit that `provision` applies and `audit` detects.
- **Pinned Ansible version**: `ansible-core==2.17.14` (the newest series whose controller supports Python 3.10, the Python of Ubuntu 22.04), pinned in `ansible/coolify-server/requirements.txt`. `community.general==12.6.6` is pinned in `requirements.yml`. Both install on stock 22.04 and 24.04 (spike, task 1.2). Rationale: the playbook is tested against exactly these versions. They are an internal detail of the CLI release, not a project choice, so they live beside the playbook and not in `aurora.yaml`.
- **System user model**: keep **root via key** (`PermitRootLogin prohibit-password`) and support a sudo-capable user as the CLI's login. Do not create a dedicated deploy user. Rationale, measured:
  - Coolify's install authorizes its own key for `$USER` and connects to the host as that user.
  - Coolify's docs call a non-root user experimental and require `NOPASSWD: ALL`, which the docs themselves say is root-equivalent. A dedicated user therefore adds no isolation and adds an unsupported path.
  - Password login stays off for every user.

### 8. Test strategy
TDD with mocha + chai, runner `pnpm cli:test`, scoped during the loop with `pnpm --dir packages/cli exec mocha --forbid-only "test/deploy/<file>.test.ts"`. `packages/cli` needs `pnpm --dir packages/cli install` once per worktree. Pure, unit-tested modules:
- `resolveDeployment` (every validation error, de-duplication, `.ppk` detection by file header);
- the vars builder (no secret in the output);
- the SSH argv builder and the remote-quoting function (no secret in argv; `accept-new`; publickey only);
- the preflight parser;
- the recap/audit parser;
- the port-probe verdict, with an injectable `TcpProbe`, following the `GitRunner` pattern;
- the tunnel-command formatter;
- `ProvisionService` with fake ports (the order of steps, the secrets routed to stdin, the access re-check after an SSH change, and errors stopping the server loop).

The existing Plesk suites must stay green untouched, except where a fixture now needs `deployment.provider: plesk`. The playbook itself is verified on a real disposable Ubuntu 24.04 VM (task 8), since mocha cannot exercise it.

## Risks / Trade-offs

- [`install.sh` writes `ROOT_USER_PASSWORD` in clear to `/data/coolify/source/.env`, which is root-only] → Accepted as Coolify's own behavior for the first install (the file's directory is `0700`, spike 1.2). The CLI sends it only while the root user is absent. The line can be removed after the user exists (measured at the same version); the CLI leaves it until the owner decides.
- [`ufw enable` or the `DOCKER-USER` rules lock out SSH (a known UFW/Docker race on some providers)] → 22/tcp is allowed before `ufw enable`. The VM verification includes a reboot to check the rules survive with SSH reachable. The provider console is the documented recovery path in the README.
- [A key change on the server (new `PermitRootLogin`) breaks Coolify's own SSH to `host.docker.internal`] → The playbook sets `prohibit-password`, which keeps key logins. The VM verification checks that Coolify validates its localhost server after provisioning.
- [Automatic reboots bounce running applications] → A declared window. `false` is available. Documented in the README.
- [`install.sh` at a version tag may still download unpinned assets from the CDN] → Unmeasured. The VM verification records the resulting image tags. If they differ from the declared version, it is treated as an incident and fixed in the playbook.
- [Target needs outbound internet (apt, PyPI, Docker, GitHub, Coolify registry)] → Stated in the README prerequisites. Air-gapped servers are out of scope.
- [`ufw-docker` is GPL-3.0] → It is downloaded on the target at run time and never vendored into the MIT npm package.
- [Ansible bootstrap time on first run] → Measured in the spike: 25 s on 22.04 and 46 s on 24.04. The venv is cached by requirements hash, so re-runs skip it.

## Migration Plan

- Existing Plesk projects add `deployment.provider: plesk` to `aurora.yaml`. Without it, `provision` stops with an error that says exactly that. Nothing else changes.
- Rollback: the change is additive in the CLI. Reverting the release restores the previous `provision`. Servers already provisioned keep their state. The server layer has no automated rollback: undoing hardening by hand is deliberate.

## Open Questions

Spike results (task 1.2, measured 2026-10-13 on two Multipass VMs, 2 CPU / 4 GB / 30 GB, arm64: Ubuntu 22.04 with Python 3.10.12 and Ubuntu 24.04 with Python 3.12.3). Captured outputs live outside the repo, in the session scratchpad.

- **[ANSWERED] Ansible bootstrap time and pin viability.** The same pins install on both releases: `ansible-core==2.17.14` (the last 2.17 release) and `community.general==12.6.6` (`requires_ansible >=2.17.0`; 13.x needs `>=2.18`). Wall-clock bootstrap, run as `sudo bash` from a fresh image: 22.04 = 25 s, 24.04 = 46 s (apt `python3-venv` 6 s, venv 1-2 s, pip 3 s, `ansible-galaxy` 15 s on 22.04 and 35 s on 24.04). `python3-venv` was missing on both stock cloud images, so the apt step is needed. Resolved dependencies on both: `Jinja2 3.1.6`, `PyYAML 6.0.3`, `cryptography 50.0.2`. Two details for the playbook tasks: the collection lands in the venv only when installed with `-p`, so the run must export `ANSIBLE_COLLECTIONS_PATH`; and without `ansible_python_interpreter=auto_silent` every run prints an "interpreter discovery" warning on stdout. Plain output (default callback, `ANSIBLE_NOCOLOR=1`) goes to **stdout**; the recap is `localhost : ok=2 changed=1 unreachable=0 failed=0 skipped=1 rescued=0 ignored=0`; a failed run exits 2; with `ANSIBLE_DISPLAY_OK_HOSTS=false` and `ANSIBLE_DISPLAY_SKIPPED_HOSTS=false` the check-mode output keeps only changed/failed tasks, their diffs and the recap.
- **[ANSWERED] `sudo -S` stdin hand-off.** It works as designed, on both releases, over SSH with the input read from a file: `ssh ops@host 'sudo -S -p "" bash -c "read -r line; echo got:\$line"' < input` with the password on line 1 and JSON on line 2 printed the JSON line, as root. `sudo -S -p '' flock -n <lock> cat` delivered the whole remaining stdin, and a 150 KB payload arrived intact (150001 bytes). A wrong password makes sudo print `Sorry, try again.` twice and `sudo: no password was provided` / `2 incorrect password attempts` on stderr, exit 1. `sudo -n true` as a password-sudo user prints `sudo: a password is required`, exit 1, which is the preflight signal. The FIFO fallback is not needed.
- **[ANSWERED] `$USER` under `sudo`.** Confirmed: `install.sh` run as `sudo` by user `ops` authorizes Coolify's key (comment `coolify`) in `/root/.ssh/authorized_keys` only, and Coolify's `servers` row 0 is `host.docker.internal`, user `root`, port 22. Neither `ops` nor `ubuntu` received it. The root-via-key decision holds. `install.sh` generated the key on the first run and reported `existing key` on re-runs, with no duplicate line. After the install `sshd -T` reports `permitrootlogin without-password` and `passwordauthentication no`.
- **[ANSWERED] `ROOT_USER_PASSWORD` in `.env`.** It is written in clear (`ROOT_USER_PASSWORD=<value>`). The file is `0644 root:root`, but its directory `/data/coolify/source` is `0700`, so only root and uid 9999 can reach it. After the admin user exists, deleting the line and re-running `install.sh` at the same version (no `ROOT_*` in the environment) exited 0, kept the user, wrote back an empty `ROOT_USER_PASSWORD=` and logged `RootUserSeeder ... 0 ms DONE`. Removal across a version upgrade was not measured. The CLI still leaves the file untouched until the owner decides.
- **[ANSWERED] `AUTOUPDATE=false` vs the instance setting.** `select is_auto_update_enabled from instance_settings` returns `f` right after a fresh install with `AUTOUPDATE=false` (`auto_update_frequency` keeps its `0 0 * * *` default, inert while disabled), and `.env` has `AUTOUPDATE=false`, `COOLIFY_VERSION=4.4.6`, `LATEST_IMAGE=4.4.6`. Running containers: `coollabsio/coolify:4.4.6`, `coollabsio/sentinel:1.0.2`, `traefik:v3.7`, `postgres:15-alpine`, `redis:7-alpine`. `install.sh` re-run with different `ROOT_*` values left the existing ones in `.env` untouched (merge keeps current values).
- **[ANSWERED] Coolify install time.** `install.sh 4.4.6` on a fresh 24.04 VM with Docker absent: 1 m 11 s reported by the script (71 s wall-clock, of which Docker 15 s and image pulls 34 s). A re-run at the same version: 34 s.
- **[DECIDED 2026-10-13] The admin user is created silently, or not at all.** Owner decision: a laptop-side DNS check of the admin email domain, plus the admin assertion and recovery in the `coolify` role (§4). Measured evidence: `install.sh` exited 0 and printed "Coolify is ready!" while `RootUserSeeder` rejected `ROOT_USER_EMAIL=ops@example.com` (`ERROR Invalid Root User Environment Variables: The email field must be a valid email address`). The seeder validates the email with `email:rfc,dns` (the domain needs DNS records) and the password with `mixedCase, letters, numbers, symbols, uncompromised` (a lookup against a breach database, so it needs outbound internet and rejects leaked passwords). On failure no user exists, `is_registration_enabled` stays `true`, so the first visitor to the dashboard could register as the instance owner, and a re-run with a corrected value does not apply it, because `install.sh` keeps the `.env` values. Correcting `ROOT_USER_EMAIL` in `.env` and re-running `install.sh` created the user (`id 0`) and set `is_registration_enabled=f`. Consequence: the CLI cannot trust the `install.sh` exit code.
- **[NEW, INFO] `install.sh` disk check.** It prints `! Insufficient total disk space: 29GB (required: 30GB)` and continues. It is a warning, not a failure, and the spec's 10 GB free minimum is the CLI's own gate.
- **[MEASURED 2026-10-14] Real VM verification (task 8).** Two Multipass VMs, Ubuntu 24.04.5 arm64, 2 CPU / 2 GB / 20 GB, `provision` run from the built CLI over key-only SSH.
  - **Times.** A first `provision` on a fresh VM took 120 s end to end (124 s on the second VM, which ended at the admin assertion). The Ansible bootstrap (apt `python3-venv`, venv, pip, `ansible-galaxy`) took about 16 s. A re-run with no changes took 8 s and `provision audit` 12 s.
  - **Image tags after the reboot.** `coollabsio/coolify:4.4.6`, `coollabsio/sentinel:1.0.2`, `traefik:v3.7`, `postgres:15-alpine`, `redis:7-alpine`. `.env` holds `COOLIFY_VERSION=4.4.6`, `LATEST_IMAGE=4.4.6` and `AUTOUPDATE=false`. The declared version is the one that runs, so the "unpinned CDN assets" risk did not materialize for 4.4.6.
  - **Defects the real run exposed, all fixed in the bundle.** `ansible-galaxy collection install` takes `--collections-path`, not `--path`. `ufw-docker install` refuses to run before Docker exists. Measured in the pinned `install.sh` v4.4.6: it installs Docker with `curl -fsSL https://get.docker.com | sh` (the latest release; its `DOCKER_VERSION="latest"` is only a label), skips that step when `docker` is present, requires Docker 24 or newer, and then writes `/etc/docker/daemon.json` with the address pool and restarts Docker before it starts any container. So the `coolify` role installs Docker with the same script, applies the `ufw-docker` rules, and only then runs `install.sh`, which finds Docker present. On a fresh 24.04 VM, a laptop probe of 8000, 6001 and 6002 every half second for the whole first provision (125 s, 163 samples) saw 0 successful connections. `ufw-docker check` always exits 0, so the installed rules are read from `/etc/ufw/after.rules`. An `environment:` entry on an Ansible task is rendered into the `sh -c` command line of the module, so the admin password was visible in the server's process list during the install; the shell now expands it from the run's environment.
  - **Measured, not as the design assumed.** Restarting `ufw` after `ufw-docker install` also restarted the Docker containers, and the `DOCKER-USER` rules and the `FORWARD` jumps were intact afterwards. A hand-added `ufw route allow … port 8000` does not open port 8000, because Docker translates the destination to the container port 8080 before the forward chain; the measured case uses 8080. Owner decision 2026-10-14: the firewall holds exactly the declared rules. On a VM, the audit named `ufw route allow 8080/tcp; ufw allow 9999/tcp` (the second opens no probed port) and `provision` removed both, after which the audit was clean and a re-run reported 0 items. The SSH half of the same check: with `PasswordAuthentication yes` set by hand, the audit named "Write the SSH hardening drop-in" and "Reload ssh" and exited non-zero, the server kept `yes` afterwards, and `provision` restored `PasswordAuthentication no` (the audit was clean again).
  - **Declared SSH port and original ports (measured 2026-10-14).** With `server.ssh.port: 2222` on a VM whose sshd listens on 22 and 2222, `provision` exited 0, the audit was clean, `ssh -p 2222` still worked after a second run, and `ufw show added` held only `ufw allow 2222/tcp` (22 closed from outside). A container published as `8081:80` was open from the laptop under `ufw route allow 80`, and closed once 80 and 443 were matched by conntrack's original destination port; `coolify-proxy` still answered on 80 (404) and 443 (503, no application yet). Coolify's own `servers` row for the host (`id = 0`, `host.docker.internal`) stays at port 22 after the install, so with a declared port other than 22 Coolify's container could not reach the host's SSH (`ufw` blocks 22) and its proxy did not start. Owner decision 2026-10-15: the `coolify` role keeps that row at `ssh_port`, the same way it holds auto-update off. A read-only fact reads `select port from servers where id = 0` without swallowing errors, so a missing row or column fails the run visibly; the audit reports a differing port as drift and `provision` runs `update servers set port = <ssh_port> where id = 0`. No further step is needed: Coolify retries by itself. On a VM whose sshd listened only on 2222, with `ssh.port: 2222`, `provision` exited 0 in 228 s with the row aligned in the same run, `coolify-proxy` came up about 20 s after the update and `coolify-sentinel` about 7 s after that, 80 and 443 answered from outside (404 and 503, no application yet), 22 was closed from outside, a second `provision` reported 0 items and the audit was clean. Setting the row back to 22 by hand made the audit report "Report a Coolify host server port that differs from the SSH port" and exit 2 without touching it, and `provision` fixed it (1 item); both services kept running. A default port 22 run changes nothing here (row stays 22, 0 items on re-run).
  - **Not measurable here.** The "private-range neighbour" scenario needs a second host on a private network outside the declared pool; a Multipass NAT network does not give that, so it is unverified.
