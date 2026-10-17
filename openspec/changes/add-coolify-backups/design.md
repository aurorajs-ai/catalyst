## Context

`proposal.md` (Why, Architectural artifacts) gives the motivation. `specs/cli-backups/spec.md` and the `cli-server-provisioning` delta give the required behavior. The current state that shapes the approach:

- **Deliveries 1 and 2 are in place.** `ProvisionService.provision` runs, per server, `PlatformPort.readDeployKeys`, then `ensurePlatform` (the Ansible bundle, uploaded and run as root over `RemoteShellPort`), then `ApplicationPort.ensureApplications` per environment (`services/provision.service.ts:106-174`). `provision audit` runs the playbook in check mode plus the port probe (`:73-104`).
- **Transport and secrets.** Every remote call is `RemoteShellPort.run({ argv, stdin, target, timeoutMs })`, and secrets travel on stdin only (`ports/remote-shell.port.ts:9-23`). Root is reached through `privilegeFor(sudoMode)` (`domain/privilege.ts`), whose `stdinHead` feeds `sudo -S`. `childEnvironment()` strips `CLI_SECRET_ENV_VARS` from every spawned child (`domain/child-env.ts:7-24`).
- **The Coolify session.** The per-run token is issued with `docker exec coolify php artisan tinker`, judged by the `TOKEN=` stdout marker, and revoked in `finally` (`domain/coolify-token.ts:18-61`). The issue/revoke sequence is private to `CoolifyApplicationAdapter` (`adapters/coolify-application.adapter.ts:132-179,575-588`), and the abilities are hard-coded to `["root"]` (`coolify-token.ts:27`).
- **Deploy identity.** `<project>.<env>`, both names `^[a-z][a-z0-9-]*$` (`domain/deploy-identity.ts`). It keys every delivery-2 server file. The deploy role writes exactly the `deploy_keys` it is given, and the CLI carries over the entries of other identities (`domain/deploy-key.ts:203-238`).
- **The server-side script pattern.** `roles/deploy/files/catalyst-deploy` is POSIX `sh`. It validates its identity with `case`, reads the token with the `read` builtin, pipes a curl config to `curl --config -`, parses JSON with `python3 -c`, and has a sh harness with a fake `curl` that mocha runs (`test/deploy/playbook-vars.test.ts:613`).
- **The uutils lesson.** On Ubuntu 26.04, `install … /dev/stdin <existing file>` fails, so server writes go to a new temp file followed by `mv -f` (`coolify-token.ts:63-72`).
- **Coolify resources** (delivery 2, M3): PostgreSQL is a container named by its resource uuid, `postgres:16-alpine`, with `postgres_db`/`postgres_user` from the declaration. The uploads volumes are `<backend uuid>-uploads-public` and `<backend uuid>-uploads-private` (`coolify-desired-state.ts:35-38`). Applications restart `unless-stopped`.
- **Coolify 4.4.6 facts** come from reading the tagged source (briefing, commit `f55efc85`), not from a run. Each one the design depends on becomes a measurement below:
  - `POST /databases/{uuid}/imports` with `source: server` (`deploy` or `root` ability), `replace_existing`, a 10 GiB limit, `pg_restore --single-transaction --exit-on-error`;
  - `GET …/imports/{id}` for the status;
  - application stop and start (delivery-2 M2 measured `stop`).
- **Host facts.** Docker and Ubuntu's `python3`, no Node. Outbound traffic is allowed (`ufw` default), so uploads need no open port.

## Goals / Non-Goals

**Goals:**
- One sequential, replaceable server-side job per identity, with the CLI as the only driver of list, run and restore.
- Every declaration, file and credential checked on the laptop before any remote action, except the schedule syntax, which the server validates (owner).
- Unit-test the TypeScript side with fakes, test the script with a sh harness, and measure every Coolify, rclone and systemd behavior before writing the code that depends on it.

**Non-Goals:**
- Redis, Coolify notifications, a per-server application, cross-environment restore, deleting copies at the destination (proposal, Non-goals).
- Point-in-time recovery (WAL archiving). A copy is a nightly-style logical dump.
- Backups for the Plesk provider.

## Decisions

### 1. Mechanism: one server-side job per identity (owner decision 1)
A POSIX `sh` script, run by a systemd timer per `<project>.<env>`, with rclone at a pinned version. Coolify takes part only in a restore, through its database import API.

**Alternatives rejected:**
- **Coolify's scheduled backups** (`scheduled_database_backups`, `scheduled_volume_backups`). Coolify 4.4.6 uploads only to S3 (`S3Storage` plus `mc cp`). Four of the five destinations the owner needs are not S3.
- **Coolify S3-only.** It covers one type out of five. The owner rejected narrowing the destinations.
- **Two layers: Coolify dumps, a separate uploader ships them.** Coolify writes `pg_dump > file` in place on its own schedule. An uploader on another schedule could upload a half-written dump and then delete it, and nothing joins the two schedules. One sequential job removes the race by construction.
- **A separate console application** (Node, a Go binary or a container image) that the CLI installs. The host has no Node. A Go binary or an image adds a language and a release channel for about 300 lines of shell. The data contract (A4) and the single entry point let a later change replace the script on a measured reason. The owner asked about this option, then chose the script.
- **cron.** A timer records each run and its exit status in the journal (owner decision 11), and its expression can be validated with `systemd-analyze calendar` (owner decision 4).

### 2. Configuration shape
```yaml
deployment:
  provider: coolify
  backups:
    destination:            # one per project
      type: sftp            # s3 | azure | gcs | sftp | ftps
      host: backups.example.com
      port: 22
      user: project
      host_key: "backups.example.com ssh-ed25519 AAAAC3Nz…"   # sftp only, required; the ssh-keyscan line, verified once
      path: /copies         # base folder (sftp, ftps) or prefix inside the bucket/container
      encryption: true      # optional, default false; rclone crypt
environments:
  prod:
    back:
      database: { type: postgresql, name: prod_db, user: prod_user }   # optional; without it a copy holds the volumes only
    backups:                # without this block the environment has no backups
      schedule: "*-*-* 03:00:00"   # systemd OnCalendar, server time
      retention_days: 30
```
The fields of each type:

| `type` | Required fields | rclone backend |
| --- | --- | --- |
| `s3` | `endpoint`, `bucket`, `region`, `path` | `s3` (`provider = Other`) |
| `azure` | `account`, `container`, `path` | `azureblob` |
| `gcs` | `bucket`, `path` | `google cloud storage` (service account, never the S3-interop/HMAC path) |
| `sftp` | `host`, `port`, `user`, `host_key`, `path` | `sftp` with `known_hosts_file` |
| `ftps` | `host`, `port`, `user`, `path` | `ftp` with `explicit_tls = true` |

`resolveDeployment` gains this validation for the selected environments, with every error collected into the existing single error:
- the `type` value, checked first, together with `deployment.provider` and `deployment.dns.provider`;
- the type's fields, `path`, and `encryption` as a boolean;
- `schedule` as a non-empty string on one line, with no control characters (it lands in a unit file), and `retention_days` as an integer of at least 1;
- `backups` requires `deployment.backups.destination`. It does NOT require `back.database` (golden rule 1, owner answer 2026-10-17): the copy holds what the CLI creates for that environment, the database when declared and the uploads volumes always;
- for `sftp`, `host_key` is required and must be one line of three fields, `<host pattern> <key type> <base64 key>`, with a key type `ssh-ed25519`, `ecdsa-sha2-nistp256|384|521` or `ssh-rsa`, and a host pattern equal to `host` (port 22) or `[host]:port`. A missing or malformed `host_key` is reported with the other declaration errors, before any credential is read. The CLI does not fetch the key itself: the developer verifies it once (owner);
- with `provider: plesk`, a `backups` declaration is an error. A key that would silently do nothing hides the mistake (golden rule 2, as delivery 2 did for `dns_zone`).

It returns `CoolifyEnvironmentTarget.backups?: { schedule; retentionDays }`, plus `backupDestination` on the resolved deployment.

**Contents of a copy.** `db+files` when the environment declares `back.database`, `files` otherwise. The CLI writes it to the environment settings (`CONTENTS`), the script records it in the manifest, `list` shows it, and `restore` restores exactly what the manifest records.
- **Alternative:** validating the calendar syntax on the laptop with a TypeScript parser. Rejected: systemd's grammar is large and changes between releases. The owner fixed the server's `systemd-analyze calendar` as the judge.
- **FTPS mode.** Explicit TLS (`AUTH TLS` on the declared port). Implicit FTPS (a TLS-only port, usually 990) is not offered (YAGNI). The server must present a certificate that the server's CA store trusts, because rclone verifies it by default. The guide states this when it recommends SFTP.

### 3. Run sequence in `provision`
1. Validate. Then read the local inputs, before any remote action: the delivery-2 inputs, plus the destination secrets. They are read only when a selected environment declares `backups`, and only for the declared type (`readBackupSecrets`, decision 9).
2. Per server: `readDeployKeys`, then `ensurePlatform`. The playbook vars gain `backup_schedules: [{identity, schedule}]` for the selected environments that declare `backups`, `backup_unscheduled: [identity]` for the selected ones that do not, and, when the destination is `sftp` and a selected environment declares `backups`, `backup_known_hosts: [{project, line}]` (public data). The `backup` role validates every schedule before it writes any timer (decision 4).
3. Per environment: DNS, then `ensureApplications`. `ApplicationResult` gains `resources: { backendUuid; postgresUuid? }`.
4. Per environment that declares `backups`: `BackupPort.ensureBackups(environment, resources)`. It writes the project's rclone configuration and the environment's settings through the entry point (decision 6), and reports `backup` items.
5. The summary, as today.

`provision audit` passes the same `backup_schedules`/`backup_unscheduled` (built from the declarations, never read from the server), so it judges the declared timers. It then calls `BackupPort.lastSuccess` for each environment that declares `backups`, and prints the result without changing the exit code.

### 4. The `backup` role (A1)
Tagged `backup`, run after `deploy` in `site.yml`. Tasks, in order:
1. **rclone.** `get_url` downloads `rclone-v<version>-linux-<arch>.deb` from the upstream release, with the `checksum: sha256:<pin>` of the host's architecture (`amd64` or `arm64`, both pinned in `vars/pins.yml`). `apt: deb:` then installs it from the local file. It comes from no apt repository, so unattended upgrades never touch it. A changed binary or version is drift. M5 picks the version.
2. **Script.** `copy` `files/catalyst-backup` to `/usr/local/lib/catalyst/catalyst-backup` (`0755 root:root`). The directory already exists (the `deploy` role).
3. **Directories.** `/etc/catalyst/backup` (`0700 root`) and `/var/lib/catalyst-backup` (`0700 root`).
4. **Service template.** `/etc/systemd/system/catalyst-backup@.service`: `Type=oneshot`, `ExecStart=/usr/local/lib/catalyst/catalyst-backup run %i`, `SyslogIdentifier=catalyst-backup`. `%i` is the raw instance name. M7 checks that an identity with dots and dashes passes through unchanged, and that `%I` would not.
5. **Validation.** For each `backup_schedules` entry, `systemd-analyze calendar -- '<schedule>'`, with `check_mode: false` and `changed_when: false`, so the audit runs it too. A non-zero exit fails with `backup schedule of <identity> "<schedule>" is not valid: <first line of systemd-analyze's error>. Fix environments.<env>.backups.schedule in aurora.yaml.` All validations run before task 6, so an invalid schedule leaves no timer written by the run.
6. **Timers.** Per entry, `/etc/systemd/system/catalyst-backup-<identity>.timer` with `OnCalendar=<schedule>`, `Unit=catalyst-backup@<identity>.service` and `WantedBy=timers.target`. Then `systemd: enabled, started, daemon_reload`.
7. **SFTP host key.** Per `backup_known_hosts` entry, `copy` the declared line to `/etc/catalyst/backup/<project>.known_hosts` (`0600 root`), exactly that content. A hand edit is drift in the audit. The file is public data, so it is written by the playbook and audited, unlike the secret configuration of decision 5.
8. **Unscheduled.** Per `backup_unscheduled` identity, the timer is stopped and disabled, and its file is removed. A missing unit is not an error.
9. **Helper image.** None is pre-pulled. The script runs `docker run --pull=missing` with the image digest pinned in `vars/pins.yml` (decision 5). M4 checks whether Coolify's docker cleanup removes it between runs. If it does, each run pulls it again over the allowed outbound traffic, and the risk is stated.

rclone, the script and the service template are installed on every Coolify server, whether or not a project declares backups. The server layer is shared by every project on the server, and removing them when one project declares none would break another project's backups. Only the timers follow the declarations.

**Identities outside the run are never touched.** Unlike `deploy_keys`, the role does not hold "exactly these timers". An extra `authorized_keys` line is a credential, so it is drift. An extra timer belongs to another project whose schedule this run does not know.
- **Alternative:** reading every timer from the server and carrying it over, as `chooseDeployKeys` does. Rejected: it parses unit files back for no security gain.

### 5. The script `catalyst-backup` (A4 entry point)
**Entry point**: `catalyst-backup <subcommand> <identity> [<copy id>]`, run as root.
- `subcommand` is one of `run`, `list`, `restore`, `last`, `configure-destination` and `configure-environment`. Any other value exits 2.
- `identity` is validated with the `catalyst-deploy` `case` pattern. `configure-destination` takes a project name, validated as one name.
- `copy id` must be 10 characters of the alphabet (decision 7).

**Exit codes:** `0` success; `1` a step failed (the step is named on stderr); `2` usage; `3` not configured (no environment settings or destination configuration); `4` unknown copy; `75` another run of the identity holds the lock (`flock -E 75`, the same code delivery 1 uses).

**Server paths:**

| Path | Owner, mode | Written by |
| --- | --- | --- |
| `/etc/catalyst/backup/<project>.rclone.conf` | `root 0600` | `configure-destination` (stdin from the CLI) |
| `/etc/catalyst/backup/<project>.known_hosts` (`sftp` only) | `root 0600` | the `backup` role (playbook var, public data) |
| `/etc/catalyst/backup/<project>.<env>.conf` | `root 0600` | `configure-environment` (stdin from the CLI) |
| `/var/lib/catalyst-backup/<project>.<env>/work/` | `root 0700` | `run`, removed by its trap |
| `/var/lib/catalyst-backup/<project>.<env>/restore/` | `root 0700` | `restore`, removed by its trap |
| `/var/lib/catalyst-backup/<project>.<env>/last-success` | `root 0600` | `run`, on success: `<YYYYMMDDTHHMMSSZ> <id>` |
| `/run/lock/catalyst-backup-<project>.<env>.lock` | `root` | `run`, `restore` |

- **Environment settings** (`<project>.<env>.conf`): fixed keys `CONTENTS` (`db+files` or `files`), `BACKEND_UUID`, `POSTGRES_UUID`, `POSTGRES_DB` and `POSTGRES_USER` (present only with `db+files`), `RETENTION_DAYS`, `ENCRYPTED` (`true`/`false`) and `VOLUMES` (`<volume>:<name>` pairs). The script reads each key with `sed -n 's/^KEY=\(<allowed chars>\)$/\1/p'`, never by sourcing the file. Every value is validated by the CLI before it is written (uuids `^[a-z0-9]+$`, database identifiers `^\w+$`).
- **Locking.** `exec 9>"$lock"` then `flock -n -E 75 9`, held for the whole `run` or `restore`. Two runs of one identity never overlap, a restore excludes the timer, and different identities never share a lock.
- **Temp directory and trap.** `run` empties `work/` first, so a killed earlier run cannot leave files behind. Its trap on `EXIT INT TERM HUP` removes `work/` in every case. On failure, before the manifest exists, it also tries `rclone purge` of the new remote folder. That attempt is best effort: a folder without a manifest is never listed or restored (decision 7), and retention removes it once it is old enough.
- **No pipelines for data.** POSIX `sh` has no `pipefail`, so every data step writes to a file and its exit code is checked. Examples: `docker exec … pg_dump … > "$work/database.dmp"` and `docker run … tar -czf - . > "$work/<name>.tar.gz"`.
- **`python3`** (already required by `catalyst-deploy`) does three jobs: the date arithmetic for retention, the SHA-256 of the configuration input, and the JSON of the Coolify responses. This avoids the GNU, uutils and BSD `date`/`sha256sum` differences and keeps the harness portable to macOS.
- **Logging.** Each step prints one line to stdout, and a failure prints one line to stderr. Under the timer, systemd puts both in the journal under `catalyst-backup`. Under `catalyst backup run`, the CLI prints them. Nothing secret is printed: rclone runs at its default verbosity, and Coolify response bodies are never echoed.

**`run` steps:**
1. Lock. Read the settings (exit 3 if missing). Start time `T` (UTC, `date -u +%Y%m%dT%H%M%SZ`). Generate the id. `folder=<project>/<env>/<T>-<id>`.
2. Only with `CONTENTS=db+files`: `docker exec <POSTGRES_UUID> pg_dump --format=custom --username=<POSTGRES_USER> <POSTGRES_DB> > work/database.dmp` (M3).
3. Per volume: `docker run --rm --pull=missing -v <volume>:/v:ro <helper image> tar -C /v -czf - . > work/<name>.tar.gz` (M4).
4. `rclone copy work/ catalyst-<project>:<folder>/ --config <rclone.conf>`.
5. Verify. `rclone check work/ catalyst-<project>:<folder>/ --one-way` without encryption, `rclone cryptcheck` with it (M5, M6). Both compare sizes, and hashes where the backend supports them.
6. Write `work/manifest` (first line `contents <db+files|files>`, then `<bytes> <file>` per file), then `rclone copyto` it last.
7. Remove `work/`, write `last-success`, print `COPY=<id>`.
8. Retention, last:
   - `rclone lsf --dirs-only catalyst-<project>:<project>/<env>/`;
   - keep only names matching `^[0-9]{8}T[0-9]{6}Z-<alphabet>{10}/$`;
   - `python3` computes the cutoff `now - retention_days`;
   - `rclone purge` each folder whose name date is older.
   A retention failure fails the run (exit 1), after the new copy is complete and recorded.

**`list`**: the matching folders that hold a `manifest` (`rclone lsf`, then `rclone cat <folder>/manifest`). It prints `<id>\t<T>\t<total bytes>\t<contents>`, newest first. Exit 3 if not configured.

**`last`**: prints the `last-success` line, or `never`. It never contacts the destination.

**`configure-destination <project>`**: reads the rendered rclone configuration on stdin (decision 6). It computes the SHA-256 of stdin with `python3`. If the first line of the existing file is `# catalyst-input-sha256: <same hash>`, it prints `UNCHANGED`. Otherwise it:
1. replaces the value of every line whose key is `pass` or `password` with the output of `rclone obscure -`, fed the clear value on stdin (M5);
2. writes the hash header and the result to a new temp file (`umask 077`), then `mv -f` over the file;
3. prints `WRITTEN`.

The hash covers secret material, but it sits in the same root-only file as the obscured values, which root can reverse anyway, so it exposes nothing new.

**`configure-environment <identity>`**: the same compare-and-write, for the settings on stdin, with no obscuring.

**`restore <identity> <id>`**: decision 8.

### 6. rclone configuration per type
The CLI renders the whole file in a pure function (`domain/backup-rclone-config.ts`). The script only obscures the `pass`/`password` values. Every value is on one line: the GCS JSON is minified, and the SFTP key goes to `key_pem` with its newlines written as `\n` (rclone's documented form).

```ini
[catalyst-<project>-base]
type = <backend>
<type fields and secrets>

[catalyst-<project>]
# without encryption
type = alias
remote = catalyst-<project>-base:<bucket or container>/<path>
# with encryption, instead
type = crypt
remote = catalyst-<project>-base:<bucket or container>/<path>
password = <clear; obscured by the script>
filename_encryption = off
directory_name_encryption = false
```

| `type` | `[…-base]` fields |
| --- | --- |
| `s3` | `provider = Other`, `endpoint`, `region`, `access_key_id`, `secret_access_key`, `no_check_bucket = true` (a credential limited to the bucket cannot create it; M5) |
| `azure` | `account`, `key` |
| `gcs` | `service_account_credentials = <minified JSON>`, `bucket_policy_only = true` (uniform bucket-level access; M5 with a real bucket only) |
| `sftp` | `host`, `port`, `user`, `pass` or `key_pem`, and `known_hosts_file = /etc/catalyst/backup/<project>.known_hosts` (the declared `host_key`, written by the role; rclone then refuses any other host key) |
| `ftps` | `host`, `port`, `user`, `pass`, `explicit_tls = true` |

- **One remote name for the script.** `catalyst-<project>` is always the remote the script uses: an `alias` without encryption, a `crypt` with it. The script needs no branch beyond choosing `check` or `cryptcheck`.
- **Readable layout under encryption.** `filename_encryption = off` and `directory_name_encryption = false` keep the layout of A4 readable at the destination: the date and id stay findable without rclone, and only the contents are encrypted. rclone appends `.bin` to encrypted file names. `list` and `restore` go through the crypt remote, so they see the plain names. The cost: file and folder names (project, environment, date, id, volume names) are visible to the destination's operator. They are declared values, not data.
- **No second crypt password (salt).** YAGNI.
- **Secrets reach the 0600 file only on stdin:** CLI memory → `RemoteShellPort.run` stdin (after the `sudo -S` line) → `configure-destination` → `rclone obscure -` stdin → the temp file → `mv -f`.

### 7. Copy identity and layout
- **Id**: 10 characters from `23456789abcdefghjkmnpqrstuvwxyz` (31 symbols, no `0 o 1 l i`; owner answer 2026-10-17). Each byte read from `/dev/urandom` (`od -An -tu1`) is kept only when it is below 248 (= 31 × 8), then taken modulo 31. This rejection sampling keeps every symbol equally likely, and the loop ends after 10 symbols. Entropy: 10 × log2(31) ≈ 49.5 bits.
- **Folder**: `<path>/<project>/<env>/<YYYYMMDDTHHMMSSZ>-<id>/`. The date is the UTC start of the run, so the names sort chronologically, and retention reads the age from them.
- **Contents**: `database.dmp` (only with `db+files`), `<name>.tar.gz` per volume, where `<name>` is the volume's role (`uploads-public`, `uploads-private`), not its uuid-prefixed Docker name. A copy then restores even after the backend application was recreated with a new uuid. The `manifest` comes last. **A copy is complete only with its manifest.** `list`, `restore` and retention's "never delete the new copy" all rely on it.
- **Alternative:** uploading to `<folder>.partial` and renaming. Rejected: a rename is copy-and-delete on S3, Azure and GCS, so it is not atomic there.

### 8. Restore
**The restore runs as one server-side process**: `catalyst-backup restore <identity> <id>`. The CLI opens a per-run Coolify session, passes its token on the script's stdin, and revokes it in `finally`. The script calls Coolify's API itself with the delivery-2 transport: `curl --config -` on `localhost:8000`, the token in the config on stdin, read with the `read` builtin. Steps:
1. Lock (exit 75 when busy). Read the settings. Find `<T>-<id>/` with a `manifest` among the identity's folders, or exit 4 with nothing changed.
2. Empty `restore/`. `rclone copy` the folder into it. Verify it with `check`/`cryptcheck` and with the manifest sizes.
3. Stop the backend: `POST /applications/<BACKEND_UUID>/stop`, then poll `GET /applications/<uuid>` until its status reports it stopped (M1). From here on, the trap also starts the backend.
4. Only when the manifest records `db+files`: `POST /databases/<POSTGRES_UUID>/imports` with `{"source":"server","path":"<restore>/database.dmp","replace_existing":true}`. Then poll `GET /databases/<uuid>/imports/<id>` until it succeeds or fails (M2). Coolify runs `pg_restore --exit-on-error --single-transaction --clean --if-exists`, so a failure rolls back and leaves the database as it was. A failure exits 1, naming the import, before any volume is touched. A `files` copy skips this step and leaves the database untouched.
5. Per volume: `docker run --rm -i -v <volume>:/v <helper image> sh -c 'find /v -mindepth 1 -delete && tar -C /v -xzpf -' < restore/<name>.tar.gz` (M4: ownership and modes preserved).
6. Start the backend: `POST /applications/<uuid>/start`, which returns a deployment. Poll it until `finished`, as `catalyst-deploy` does.
7. The trap, in every case: start the backend if it was stopped and not yet started, then remove `restore/`. The exit code names the first failed step.

**Token abilities.** `buildSessionTokenCommand` gains an abilities parameter. The restore asks for `["deploy","read"]`, if M1 and M2 show it is enough for stop, start, the import with `source: server` and the two status reads. Otherwise it asks for `["root"]`, recorded with the measurement. The token lives one restore, it is never written to disk, and it is revoked in `finally` like the delivery-2 session.

**Why one process, not a CLI-orchestrated sequence.**
- **CLI-orchestrated:** the CLI would make each API call itself, between several entry-point calls such as fetch, restore volumes and clean. It reuses `CoolifyApplicationAdapter`-style calls in TypeScript. But no lock can span several SSH sessions, so the timer could take a copy of a half-restored environment. And "always remove the temp files" would become a `finally` on the laptop, which a killed CLI skips.
- **One process:** the lock and the trap hold for the whole restore on the machine where the data lives. That is exactly what owner decision 8 asks for (always clean up, and no backup during a restore), and it keeps the entry point the single contract a future replacement inherits (A4). The cost: the API calls live in shell and are tested by the harness with a fake `curl`, not in mocha.

**Interruption** (SSH drop or CLI timeout): the remote process gets `SIGHUP`, and the trap starts the backend and cleans up. A Coolify import already queued keeps running inside Coolify. Running `restore` again with the same id is safe: it stops the backend, imports with `replace_existing` and rewrites the volumes. The guide says so.

### 9. CLI side
- **`BackupPort`** (`ports/backup.port.ts`):
  - `ensureBackups(target, resources): Promise<PlatformItem[]>`;
  - `listCopies(target): Promise<BackupCopy[]>`;
  - `runBackup(target): Promise<BackupCopy>`;
  - `restoreCopy(target, copyId): Promise<void>`;
  - `lastSuccess(target): Promise<BackupCopy | undefined>`.
  `BackupCopy = { id; date; bytes? }`. The JSDoc carries the delivery-1 secret contract: secrets come through the constructor, and none is ever part of a result or an error.
- **`CoolifyBackupAdapter`** (`adapters/coolify-backup.adapter.ts`), built with `{ remoteShell, logger, secrets: { destination?: BackupDestinationSecrets; sudoPassword? } }`.
  - `destination` exists only in a `provision` run. Calling `ensureBackups` without it throws. That is a wiring error that fails at once, never a silent skip.
  - Each method runs the preflight probe for the sudo mode (as `CoolifyApplicationAdapter.detectPrivilege` does), then one `RemoteShellPort.run` of `[...privilege.prefix, '/usr/local/lib/catalyst/catalyst-backup', <subcommand>, <identity>, <id?>]`, with `stdin = privilege.stdinHead + <payload>`.
  - Exit codes map to errors: 3 → "backups of <env> are not set up on <host>; run catalyst provision"; 4 → "no complete copy <id> for <env>"; 75 → "a backup or restore of <env> is in progress on <host>". Any other non-zero code reports the script's last stderr line, which never holds a secret.
  - **Timeouts:** `list`, `last` and `configure-*` 5 minutes; `run` and `restore` 4 hours. M9 records real durations, and the guide states the limit.
- **The shared Coolify session** (`adapters/coolify-session.ts`): `openSession(remote, privilege, abilities)` and `closeSession(…)`, extracted from `CoolifyApplicationAdapter` with its tests kept green. The restore wraps the entry-point call in it: `openSession`, the call with the token on stdin, `closeSession` in `finally`. A revoke failure fails the command, as in delivery 2.
- **`ensureBackups`**:
  - renders the rclone configuration from the destination and its secrets, and the environment settings from `resources`, the declared database, `UPLOAD_VOLUMES` and `retention_days`;
  - sends each to its `configure-*` subcommand;
  - reports `backup: wrote the destination configuration of <project>` or `backup: wrote the backup settings of <env>` only on `WRITTEN`.
  The destination configuration is written once per project per server, not once per environment.
- **Commands** (`src/commands/backup/{list,run,restore}.ts`): flags `--config/-c` (default `./aurora.yaml`) and a required `--env`. `restore` also takes a required `--copy`, validated against the id shape before any remote action.
  - Each command resolves the deployment for that one environment and requires `deployment.provider: coolify` and `environments.<env>.backups`, naming the key otherwise.
  - Each builds the adapter with no destination secrets.
  - `list` prints a table (ID, date UTC, size, newest first). `run` prints the new id. `restore` prints each step's line and the result.
- **`readBackupSecrets(deployment, env)`** in `adapter.factory.ts`: it reads exactly the variables of decision 2's type (spec), reads the GCS and SFTP key files, and checks that the GCS file parses as JSON. It is called by `provision` only, before any remote action, and only when a selected environment declares `backups`.
- **`child-env.ts`**: the six secret variables join `CLI_SECRET_ENV_VARS`. The two `*_FILE` variables are paths, and the CLI reads the files itself.
- **Harness rules:** none governs `packages/cli/**`. The port/adapter split mirrors `src/deploy/`.

### 10. Secret inventory
| Secret | Where it lives | How it travels | Who can read it |
| --- | --- | --- | --- |
| Destination credentials (S3 keys, Azure key, GCS service-account JSON, SFTP password or key, FTPS password) | `CATALYST_BACKUP_*` env vars or the key files on the laptop. On the server, `/etc/catalyst/backup/<project>.rclone.conf` (`0600 root`): passwords obscured (reversible), keys and JSON in clear | Env var or file → CLI memory → `RemoteShellPort` stdin → `configure-destination` → `rclone obscure -` stdin → temp file → `mv -f` | The developer; root on the server (stated in the guide); the job (root) |
| Encryption password | `CATALYST_BACKUP_ENCRYPTION_PASSWORD` on the laptop; obscured in the same file | Same path as the credentials | The developer; root on the server. Losing it loses every encrypted copy |
| Per-run Coolify restore token (`deploy`,`read` or `root`, per M1/M2) | CLI memory and the script's shell variable for one restore; revoked in `finally` | Tinker stdout over SSH → `RemoteShellPort` stdin → the script's `read` → `curl --config -` stdin | The CLI process; the restore process (root) |
| Database contents and uploaded files | The temp directories during a run or restore (`0700 root`), always removed; the destination, encrypted with `encryption: true` | `docker exec`/`docker run` stdout → file → rclone (TLS or SSH, per backend) | Root on the server; the destination's operator, unless encrypted |

Nothing is logged: the adapter logs subcommands and changed-item labels, rclone runs at its default verbosity, and Coolify response bodies are never echoed.

### 11. Test strategy
TDD with mocha + chai, runner `pnpm cli:test`, scoped as `pnpm --dir packages/cli exec mocha --forbid-only "test/deploy/<file>.test.ts"`, after `pnpm --dir packages/cli install`.

**Pure, unit-tested modules:**
- the backup validation in `resolveDeployment`: types, fields per type, the SFTP `host_key` (missing, malformed, host or port not matching), `encryption`, a one-line `schedule`, `retention_days`, `backups` without a destination, `backups` without a database accepted with contents `files`, Plesk with `backups`, no block = no backups;
- `readBackupSecrets`: only the declared type's variables, each missing variable, both SFTP variables, an unreadable file, non-JSON credentials, the encryption password, nothing read without a `backups` block;
- the rclone configuration renderer: each type, `alias` vs `crypt`, one-line values (PEM `\n`, minified JSON), `pass`/`password` left in clear for the script, and no field of another type;
- the environment settings renderer, with value validation;
- the entry-point command builders (constants plus a validated identity or id; payloads only in stdin) and the copy-id validator;
- the parsers of `list`, `last`, the `COPY=` marker and `UNCHANGED`/`WRITTEN`;
- `buildPlaybookVars` with `backup_schedules`/`backup_unscheduled` (no secret);
- `CLI_SECRET_ENV_VARS`;
- `buildSessionTokenCommand` with abilities.

**With fakes:**
- `CoolifyBackupAdapter` with a fake `RemoteShellPort`:
  - `ensureBackups` sends both payloads only on stdin, and reports items only on `WRITTEN`;
  - each exit code maps to its error;
  - `restoreCopy` opens the session with the chosen abilities, puts the token only in stdin, and revokes it on success and when the call throws;
  - no secret appears in any argv, result or error.
- `ProvisionService`: `ensureBackups` runs only for environments that declare `backups`, after their `ensureApplications`. The audit prints the last success without changing `clean`.
- The commands: env without `backups`; provider not `coolify`; a malformed `--copy` rejected before any remote action; no `CATALYST_BACKUP_*` read by `list`, `run` or `restore`.
- `product-context.test.ts` extended to the `backup` role.

**The script harness** `roles/backup/tests/catalyst-backup.test.sh`, run by mocha like the deploy harness, is written first and seen failing against an empty script. Fakes on the PATH:
- `rclone` keeps a fake destination tree in a temp directory, records argv and stdin, fails on demand, and makes `obscure -` deterministic;
- `docker` fakes `exec … pg_dump` and `run … tar`, with failure modes;
- `curl` answers the restore API;
- `flock` and `date` give a fixed "now" and a busy-lock mode.
Real `python3`. Cases:
- the run layout, with the manifest uploaded last;
- every step failing: temp removed, exit 1, no manifest, journal line on stderr;
- retention at 3, 8 and 30 days, plus a foreign folder;
- the busy lock exits 75; a bad subcommand, identity or id exits 2; not configured exits 3;
- `list` order and hidden incomplete copies;
- restore with an unknown id: exit 4 and zero `curl`/`docker` calls;
- the restore call order, with `replace_existing: true`;
- an import failure: start still called, temp removed, exit 1;
- encryption uses `cryptcheck`;
- `configure-*` returns `UNCHANGED` and `WRITTEN`, the obscured keys go through stdin, and the file is created `0600`;
- the token never appears in any fake's argv.
Plus `sh -n` and `shellcheck`.

**On servers** (Ansible, systemd, rclone backends, Coolify), since mocha cannot exercise them: measurements M1–M8 first, then task-group verification on Multipass with emulators for all five types, then the owner's public server with one real destination (M9).
- `s3`, `sftp` and `ftps` run end to end through the CLI against MinIO, an SFTP container and an FTPS container, because their declared fields reach those servers.
- Azurite and fake-gcs-server need an emulator endpoint that the declaration does not carry (YAGNI: real Azure and GCS need none). For those two, the measurement uses the CLI-rendered configuration plus one hand-added emulator endpoint line, and runs the shipped script against it.

## Risks / Trade-offs

- [The database and the files are copied seconds apart, not as one snapshot] → Stated in the guide (owner). A file uploaded between the dump and the archive may exist without its row, or the reverse.
- [The dump and the archives sit on the server's disk during a run] → They are removed in every case. A server whose free disk is smaller than one copy fails the run visibly. The guide states the requirement, and `provision`'s 10 GB minimum is no guarantee for large data.
- [Coolify's import refuses dumps over 10 GiB (`StartDatabaseImport.php:30`)] → Read from the source and confirmed in M2. Larger databases cannot be restored through this path. The guide states the limit, and a later change can restore with `pg_restore` directly on a measured need.
- [Coolify API facts were read, not run] → M1 and M2 run before the restore code, and the harness's fake `curl` answers with the measured shapes.
- [A restore interrupted after the stop] → The trap starts the backend. Running restore again is idempotent (decision 8).
- [A restore interrupted while Coolify's import is running] → The import runs on inside Coolify and commits or rolls back on its own. The backend, restarted by the trap, sees the old database until then. The guide says to run the restore again.
- [Root on the server can read the destination credentials and the encryption password] → Accepted by the owner and stated in the guide. Mitigation: a dedicated credential limited to one folder or bucket.
- [Destination file names are visible to its operator under encryption] → Only declared values (project, environment), dates, ids and volume roles (decision 6).
- [The SFTP destination changes its host key (a reinstall, a key rotation)] → Every copy fails before uploading, the journal records the host-key error, and `provision audit` keeps showing the previous last success. The developer verifies the new key and updates `host_key` (guide). This is the intended visible failure (golden rule 2).
- [A wrong `host_key` pasted without verification] → The check is only as good as the developer's one-time verification (owner). The guide shows how to compare the fingerprint with the destination provider's.
- [The helper image may be pruned by Coolify's cleanup] → Each run then pulls it again over outbound traffic (M4). A registry outage at backup time fails the run visibly.
- [A missed schedule while the server is down is not run later] → No `Persistent=` is declared (the owner did not ask for it). Deferrable open question.
- [A failed scheduled run is visible only in the journal and as an old date in `provision audit`] → Accepted (owner decision 11). Coolify's notifications are not available for this path.
- [rclone is installed from an upstream `.deb`, not the Ubuntu archive] → Pinned version and checksum per architecture. A bump repeats M5.

## Migration Plan

- No migration: backups are new and opt-in. An existing project adds the declarations and runs `catalyst provision`, which installs the role and writes the configuration, and then `catalyst backup run --env <env>` to take and check the first copy (guide).
- Rollback: remove the `backups` blocks and run `provision` (timers removed). The copies at the destination, the rclone binary and the root-only configuration files stay (open question on the configuration files).

## Open Questions

Owner questions (answered):
- **Q1 [DECIDED 2026-10-17].** Copy id: 10 characters from the 31 symbols `23456789abcdefghjkmnpqrstuvwxyz`, rejection sampling, ≈ 49.5 bits (decision 7). The "32" of the brief was an arithmetic error.
- **Q2 [DECIDED 2026-10-17].** `backups` without `back.database` is valid (golden rule 1). The copy holds the uploads volumes only, the manifest records `files`, `list` shows it, and `restore` restores only the volumes (decisions 2, 5 and 8).
- **Q3 [DECIDED 2026-10-17].** SFTP requires `deployment.backups.destination.host_key`, the `ssh-keyscan` line the developer verifies once. The role writes it to a root-only `known_hosts` file that the rclone configuration uses, and a missing one is a validation error before any credential is read (decisions 2, 4 and 6). FTPS stays explicit TLS with a certificate the server trusts.

Deferrable (answered without changing the approach):
- The root-only rclone configuration and environment settings stay on the server after a `backups` block or the destination is removed. Should `provision` remove them? Today they are removed by hand (guide).
- Should the audit treat a stale last success (older than the schedule implies) as drift? Today it only reports it (owner decision 11).
- Should timers declare `Persistent=true`, so a schedule missed while the server was down runs at boot?

Measurements. Each one is a task scheduled before the code that depends on it. Results are recorded here as [ANSWERED].
- **M1. Application stop and start.** On a Coolify 4.4.6 VM provisioned by this CLI, with a deployed backend:
  - `POST /applications/{uuid}/stop` and `POST /applications/{uuid}/start`: their exact routes, responses and the abilities they need (`deploy` alone, `deploy`+`read`);
  - which field of `GET /applications/{uuid}` shows "stopped", how long it takes, and how many containers remain;
  - that `start` returns a deployment that reaches `finished`, and whether it pulls the `:<env>` tag again.
- **M2. Database import.** On the same VM:
  - `POST /databases/{uuid}/imports` with `source: server`, an absolute host path under `/var/lib/catalyst-backup/` (`0700 root`), and `replace_existing: true`, using a `pg_dump --format=custom` from the same database: the response, the status route and its terminal values, and the abilities needed (`deploy`+`read` vs `root`) for the import and for the status;
  - a dump into a populated database with `replace_existing: true` (rows changed back, rows added since the dump gone) and without it (expected failure and rollback);
  - a deliberately corrupt dump: failure reported, database unchanged;
  - whether Coolify needs read access to the path as its own user, or copies it as root over its SSH to localhost;
  - the 10 GiB limit message;
  - the import with the backend stopped vs running.
- **M3. `pg_dump` from the Coolify PostgreSQL container.** `docker exec <uuid> pg_dump --format=custom --username <user> <db>`: whether local-socket authentication needs no password inside the `postgres:16-alpine` container, whether the exit code reflects a failure (a wrong database name), and the dump's size and time for the scaffold's database. Also whether `pg_restore --list` reads the dump.
- **M4. Volume archive and restore.**
  - `docker run --rm -v <vol>:/v:ro <image> tar -C /v -czf - .` while the backend runs and writes;
  - the extraction with `find -delete` plus `tar -xzpf -`, preserving the owner (the `node` user) and modes, and removing extra files;
  - the helper image and its digest (a minimal image with `tar`, `gzip` and `find`);
  - whether Coolify's scheduled docker cleanup removes that image between runs.
- **M5. rclone.**
  - The version to pin, with the `.deb` checksums for amd64 and arm64;
  - `rclone obscure -` reading stdin;
  - per backend, against MinIO, Azurite, fake-gcs-server, an SFTP container (OpenSSH, with and without `md5sum`/`sha1sum` on the server) and an FTPS container (explicit TLS, with a test CA trusted by the VM): which hash `rclone check` uses, or that it falls back to size only;
  - `no_check_bucket` for an S3 credential without `CreateBucket`;
  - `key_pem` with a single-line PEM for SFTP;
  - SFTP with `known_hosts_file` holding the `ssh-keyscan` line: the copy succeeds, and with the server's host key changed it fails before any upload, with the error text the journal will show;
  - the exit code of `check` on a size mismatch;
  - on a real GCS bucket only if the owner's destination is GCS: `bucket_policy_only`.
- **M6. rclone crypt.** `crypt` over the base remote with `filename_encryption = off`: the names at the destination (`.bin` suffix), `rclone cryptcheck` on a good and on a tampered file, `copy` back and decryption, and a wrong password failing visibly.
- **M7. systemd.**
  - `systemd-analyze calendar` on Ubuntu 22.04, 24.04 and 26.04: the exit code and output for `*-*-* 03:00:00`, `daily`, `every night` and an empty string;
  - a timer `catalyst-backup-alpha.prod.timer` with `Unit=catalyst-backup@alpha.prod.service`, where `%i` passes `alpha.prod` and an identity with `-` unchanged and `%I` does not;
  - a failed oneshot run in `journalctl -u catalyst-backup@<identity>` and in `systemctl list-timers`;
  - the role's check-mode drift for a changed `OnCalendar`.
- **M8. Ubuntu 26.04 coreutils.** On 26.04 (uutils): `mv -f` over an existing file, `mktemp`, `od -An -tu1 -N` on `/dev/urandom`, `umask 077` file creation, `find -mindepth 1 -delete` on the host if used, and `flock -n -E 75`.
- **M9. Restore end to end on the owner's public server**, with one real destination that the owner names (task 1.2): provision, a scheduled copy at a near schedule, nothing left on the server, `list`, a data change (a row and an uploaded file), then `restore` of the copy, the row and the file as in the copy, and the backend healthy. Also the durations of a run and a restore.
