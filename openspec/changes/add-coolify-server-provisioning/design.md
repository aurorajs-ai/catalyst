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
4. **Run**: `sudo -S -p '' flock -n /run/lock/catalyst-provision.lock <venv>/bin/ansible-playbook -c local -i localhost, site.yml`, with the variables passed as `-e @<uploaded vars.json>`. The vars file holds only non-secret declarations, generated by a pure function from `CoolifyServerTarget`.
   - Secrets travel on stdin. The first line is the sudo password (only when supplied). The rest is a JSON object that a small wrapper in the bundle reads into the playbook's environment, where tasks access it with `lookup('env', …)` under `no_log: true`.
   - `flock -n` makes a concurrent run fail fast (spec "Concurrent runs").
   - The whole playbook runs as root, so there is no Ansible `become` and no second password channel.
5. **Verify access** (laptop side): after a run that changed the SSH item, open a fresh connection (`true`) before reporting success.

- The audit runs steps 1-4 with `--check --diff`. It uses the default callback with `ANSIBLE_DISPLAY_OK_HOSTS=false` and `ANSIBLE_DISPLAY_SKIPPED_HOSTS=false`, so the output lists only changed/failed tasks and their diffs. A pure parser reads the `PLAY RECAP` (`changed=N failed=N`) and the changed task names into a `PlatformAudit`.
- **Alternatives**: bash scripts (rejected: idempotency and drift written by hand). Ansible on the laptop (rejected: Python + Ansible installed locally, WSL on Windows). cloud-init (rejected: first boot only, provider-dependent, and its docs advise against re-running it on production). apt `ansible-core` (rejected: 2.16 on 24.04 vs 2.12 on 22.04 breaks "all servers identical"). The `json` callback (rejected: it lives in `ansible.posix`, one more collection, for data the recap already gives).

### 4. Playbook contents (`packages/cli/ansible/coolify-server/`)
One role per concern, tagged, in this order:
- **`preflight`**: asserts the release (`22.04` | `24.04`), CPU, RAM and disk. This repeats step 1 on purpose: the laptop step fails early with a friendly message, and the playbook assert keeps the bundle safe when run by hand. Ubuntu 20.04 is excluded although Coolify supports it: its standard security support ended in 2025, so `unattended-upgrades` would install nothing without Ubuntu Pro.
- **`packages`**: `apt upgrade` (`dist`), plus `unattended-upgrades` with `50unattended-upgrades` settings for the Ubuntu default security origins and `20auto-upgrades` with a daily run. `Automatic-Reboot` and `Automatic-Reboot-Time` follow `automatic_reboot`.
- **`ssh`**: writes `/etc/ssh/sshd_config.d/00-catalyst.conf` with `PasswordAuthentication no`, `KbdInteractiveAuthentication no` and `PermitRootLogin prohibit-password`. The `00-` prefix matters: sshd keeps the first value it reads, and some cloud images ship `50-cloud-init.conf` with `PasswordAuthentication yes`. The handler validates with `sshd -t` and then reloads `ssh`. Any validation failure aborts before the reload.
- **`fail2ban`**: package + `/etc/fail2ban/jail.d/catalyst-sshd.local` with `enabled = true` and the upstream defaults written out explicitly (`bantime 10m`, `findtime 10m`, `maxretry 5`), so the audit can detect a change.
- **`firewall`**: `ufw default deny incoming`, `allow 22/tcp`, then `ufw enable`, in that order, so the SSH session survives. Then `ufw-docker` is downloaded at the pinned tag and its checksum verified, and `ufw-docker install --docker-subnets <docker_address_pool>` is run. Finally `ufw route allow proto tcp from any to any port 80` and `443`.
- **`docker` / `coolify`**: `/etc/docker/daemon.json` `default-address-pools` gets `docker_address_pool`, and the same value goes to `install.sh` (`DOCKER_ADDRESS_POOL_BASE`). A read-only fact task (`check_mode: false`, `changed_when: false`) reads the installed version from the `coolify` container image tag.
  - When Coolify is absent or the version differs, `install.sh` is fetched from the version's GitHub tag and run with the version argument, `AUTOUPDATE=false`, and, only when absent, the three `ROOT_*` variables from the environment.
  - In check mode a `debug` task with `changed_when: <would install>` makes the difference visible as drift.
  - The task never touches `/data/coolify/source/.env` except through `install.sh`, which merges and keeps the current values.

### 5. Why the Docker address pool is declared (new, beyond D4)
`ufw-docker` trusts every private range by default, and Coolify's default pool is `10.0.0.0/8`. On a cloud VM inside a `10.x` virtual network, a neighbour VM would then reach Coolify's dashboard port through `DOCKER-USER`. That contradicts "assume the machine is directly exposed". Declaring a narrow pool and trusting only it closes the gap. It also avoids the routing overlap between Docker's `10.0.0.0/8` and the VNet. The example value is `172.30.0.0/16`.

**Alternative**: a CLI constant (rejected: golden rule 1, and the right value depends on the network the developer sits in).

### 6. Dashboard access in delivery 1: SSH tunnel
8000/6001/6002 are never opened. The CLI prints `ssh -N -i <key> -p <port> -L 8000:localhost:8000 -L 6001:localhost:6001 -L 6002:localhost:6002 <user>@<host>`. Connections from the host itself to a published port do not cross the `FORWARD`/`DOCKER-USER` chain, so the tunnel works with the firewall closed. This is verified on the VM (task 8). Delivery 2 adds a dashboard domain through Coolify, still without opening 8000.

**Alternative**: open 8000 restricted to the developer's IP (rejected: IPs change, and the rule becomes drift).

### 7. D8 proposals (for owner review)
- **Kernel-reboot window**: automatic reboot ON, at a declared time (example `04:00`, server local time), with `Automatic-Reboot-WithUsers true`. Rationale: security updates that need a reboot (kernel, libc) otherwise sit unapplied indefinitely. The containers have `restart: always`, so a nightly bounce costs about a minute of downtime at a known hour. `false` is available for servers whose owner reboots by hand. The key has no default, so the choice is always explicit.
- **Pinned Coolify version**: `deployment.coolify.version` is exact and required, and `AUTOUPDATE=false` is set on every install. Rationale: Coolify auto-updates independently per server, so two servers provisioned a week apart would differ. A version change is a reviewed YAML edit that `provision` applies and `audit` detects.
- **Pinned Ansible version**: `ansible-core` 2.17.x (the newest series whose controller supports Python 3.10, the Python of Ubuntu 22.04), pinned in `ansible/coolify-server/requirements.txt`. `community.general` is pinned in `requirements.yml`. Rationale: the playbook is tested against exactly these versions. They are an internal detail of the CLI release, not a project choice, so they live beside the playbook and not in `aurora.yaml`.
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

- [`install.sh` writes `ROOT_USER_PASSWORD` in clear to `/data/coolify/source/.env`, which is root-only] → Accepted as Coolify's own behavior for the first install. The CLI sends it only on first install. Whether the line may be removed afterwards is an open question.
- [`ufw enable` or the `DOCKER-USER` rules lock out SSH (a known UFW/Docker race on some providers)] → 22/tcp is allowed before `ufw enable`. The VM verification includes a reboot to check the rules survive with SSH reachable. The provider console is the documented recovery path in the README.
- [A key change on the server (new `PermitRootLogin`) breaks Coolify's own SSH to `host.docker.internal`] → The playbook sets `prohibit-password`, which keeps key logins. The VM verification checks that Coolify validates its localhost server after provisioning.
- [Automatic reboots bounce running applications] → A declared window. `false` is available. Documented in the README.
- [`install.sh` at a version tag may still download unpinned assets from the CDN] → Unmeasured. The VM verification records the resulting image tags. If they differ from the declared version, it is treated as an incident and fixed in the playbook.
- [Target needs outbound internet (apt, PyPI, Docker, GitHub, Coolify registry)] → Stated in the README prerequisites. Air-gapped servers are out of scope.
- [`ufw-docker` is GPL-3.0] → It is downloaded on the target at run time and never vendored into the MIT npm package.
- [Ansible bootstrap time on first run] → Unmeasured. The VM verification measures it. The venv is cached by requirements hash, so re-runs skip it.

## Migration Plan

- Existing Plesk projects add `deployment.provider: plesk` to `aurora.yaml`. Without it, `provision` stops with an error that says exactly that. Nothing else changes.
- Rollback: the change is additive in the CLI. Reverting the release restores the previous `provision`. Servers already provisioned keep their state. The server layer has no automated rollback: undoing hardening by hand is deliberate.

## Open Questions

- **Ansible bootstrap time and pin viability** (spike, task 1): confirm that `ansible-core` 2.17.x plus `community.general` installs through pip on stock Ubuntu 22.04 and 24.04, and measure the time. Its outcome changes only pinned numbers.
- **`sudo -S` stdin hand-off**: confirm that after `sudo -S` consumes the password line, the remaining stdin reaches the wrapped command. The fallback, also stdin-only, is a second `run` that pipes the JSON to a root-owned FIFO inside the run's temporary directory.
- **`$USER` under `sudo`**: confirm on the VM that `install.sh` run through `sudo` authorizes Coolify's key for `root` (and not for the login user). The decision above assumes `root`.
- **`ROOT_USER_PASSWORD` in `.env` after the first boot**: can the line be removed without breaking a later `install.sh` upgrade? Until the owner answers, the CLI leaves the file untouched (golden rule 3: no change without a measured need).
- **`AUTOUPDATE=false` vs the instance setting**: confirm that a fresh install with `AUTOUPDATE=false` shows auto-update disabled in Coolify's settings. Checking it through the API belongs to delivery 2.
