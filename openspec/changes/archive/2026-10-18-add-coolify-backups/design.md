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
1. **rclone.** `get_url` downloads `rclone-v<version>-linux-<arch>.deb` from the upstream release, with the `checksum: sha256:<pin>` of the host's architecture (`amd64` or `arm64`, both pinned in `vars/pins.yml`). `apt: deb:` then installs it from the local file. It comes from no apt repository, so unattended upgrades never touch it. In check mode `get_url` writes nothing and `apt: deb:` would fail on a server without the file, so both run only outside check mode and the audit reads the installed package version (`dpkg-query`) and reports a difference from the pin as drift. M5 picks the version.
2. **Script.** `copy` `files/catalyst-backup` to `/usr/local/lib/catalyst/catalyst-backup` (`0755 root:root`). The directory already exists (the `deploy` role).
3. **Directories.** `/etc/catalyst/backup` (`0700 root`) and `/var/lib/catalyst-backup` (`0700 root`).
4. **Service template.** `/etc/systemd/system/catalyst-backup@.service`: `Type=oneshot`, `ExecStart=/usr/local/lib/catalyst/catalyst-backup run %i`, `SyslogIdentifier=catalyst-backup`. `%i` is the raw instance name. M7 checks that an identity with dots and dashes passes through unchanged, and that `%I` would not.
5. **Validation.** For each `backup_schedules` entry, `systemd-analyze calendar -- '<schedule>'`, with `check_mode: false` and `changed_when: false`, so the audit runs it too. A non-zero exit fails with `backup schedule of <identity> "<schedule>" is not valid: <first line of systemd-analyze's error>. Fix environments.<env>.backups.schedule in aurora.yaml.` All validations run before task 6, so an invalid schedule leaves no timer written by the run.
6. **Timers.** Per entry, `/etc/systemd/system/catalyst-backup-<identity>.timer` with `OnCalendar=<schedule>`, `Unit=catalyst-backup@<identity>.service` and `WantedBy=timers.target`. Then `systemd: enabled, started, daemon_reload`.
7. **SFTP host key.** Per `backup_known_hosts` entry, `copy` the declared line to `/etc/catalyst/backup/<project>.known_hosts` (`0600 root`), exactly that content. A hand edit is drift in the audit. The file is public data, so it is written by the playbook and audited, unlike the secret configuration of decision 5.
8. **Unscheduled.** Per `backup_unscheduled` identity, the timer is stopped and disabled, and its file is removed. A missing unit is not an error.
9. **Helper image.** None is pre-pulled. The script runs `docker run --pull=missing` with an image that ships **GNU tar**: `debian:trixie-20261005-slim@sha256:a29215f6a35e51e22adffa17f89e9d2ef06214e64a2bad10d765c46aea49f11f` (GNU tar 1.35, gzip, GNU findutils; amd64 and arm64), pinned by `helper_image` in the script, the only place that holds it (M10). BusyBox tar is not used: it exits 1 when a file disappears during the archive, and it does not keep a symlink's owner on extraction (M4). The image is referenced as `<name>:<tag>@<digest>`, which Docker stores without a tag, so Coolify's docker cleanup (`grep -v '<none>'`) leaves it in place between runs (M4).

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

- **Environment settings** (`<project>.<env>.conf`): fixed keys `CONTENTS` (`db+files` or `files`), `BACKEND_UUID`, `POSTGRES_UUID`, `POSTGRES_DB` and `POSTGRES_USER` (present only with `db+files`), `RETENTION_DAYS` and `VOLUMES` (`<volume>:<name>` pairs). The script reads each key with `sed -n 's/^KEY=\(<allowed chars>\)$/\1/p'`, never by sourcing the file. Every value is validated by the CLI before it is written (uuids `^[a-z0-9]+$`, database identifiers `^\w+$`). The encryption mode is not a setting: the script reads the type of the remote `catalyst-<project>` in `<project>.rclone.conf` (`crypt` or `alias`), so the mode has one source, the destination configuration. That file's `remote` value (the base remote and the destination's path) is what retention uses.
- **Locking.** `exec 9>"$lock"` then `flock -n -E 75 9`, held for the whole `run` or `restore`. Two runs of one identity never overlap, a restore excludes the timer, and different identities never share a lock.
- **Temp directory and trap.** `run` empties `work/` first, so a killed earlier run cannot leave files behind. Its trap on `EXIT INT TERM HUP PIPE` removes `work/` in every case (an SSH session without a tty may deliver `PIPE`, or nothing, when the client goes away; an untrapped signal would skip the cleanup). The cleanups of `run` and `restore` ignore `PIPE` first: a vanished client also closes stdout and stderr, and a second `PIPE` from the cleanup's own message would abort it before the backend start. The failed step is printed last, after rclone's own message and the cleanup's lines, because the CLI reports the last stderr line. On failure, before the manifest exists, it removes the new remote folder with `rclone delete <folder>/` plus `rclone rmdirs <folder>/` (not `purge`, see below), **only if the run started uploading to it**. The script records that state (`uploading=1`) right before the first `rclone copy`. A run that fails earlier, at the dump or an archive, never touches the destination. On SFTP and FTPS, `delete` and `rmdirs` of a missing folder exit 3 with `ERROR` lines (M10), so the cleanup must not run for a folder that was never created. The cause is fixed at its source: there is no "treat not-found as success" net. The removal is best effort: a folder without a manifest is never listed or restored (decision 7), and retention removes it once it is old enough.
- **No pipelines for data.** POSIX `sh` has no `pipefail`, so every data step writes to a file and its exit code is checked. Examples: `docker exec … pg_dump … > "$work/database.dmp"` and `docker run … tar -czf - . > "$work/<name>.tar.gz"`.
- **`python3`** (already required by `catalyst-deploy`) does three jobs: the date arithmetic for retention, the SHA-256 of the configuration input, and the JSON of the Coolify responses. This avoids the GNU, uutils and BSD `date`/`sha256sum` differences and keeps the harness portable to macOS.
- **Logging.** Each step prints one line to stdout, and a failure prints one line to stderr. Under the timer, systemd puts both in the journal under `catalyst-backup`. Under `catalyst backup run`, the CLI prints them. Nothing secret is printed: rclone runs at its default verbosity, and Coolify response bodies are never echoed.
- **No `ERROR` line on a successful run.** A journal that shows errors on good runs trains people to ignore it. Three measured sources are avoided by construction:
  - `check` without a common hash prints `ERROR : No common hash found` on every run, even with `--size-only` or `-q` (M10). Hash-less remotes are therefore verified with `rclone check --one-way --download`, which prints nothing on a clean run (step 5).
  - `rclone purge` with a bucket-limited S3 key prints `ERROR : … GetBucketVersioning … 403` while exiting 0 (M5). The script never uses `purge`: it uses `delete` plus `rmdirs`, which are clean on all six remotes (M10).
  - `delete`/`rmdirs` of a missing folder print `ERROR` lines on SFTP and FTPS (M10). The script only removes folders it uploaded to, or that `lsf` listed in the same run. The harness asserts that a successful run's output holds no `ERROR`.

**`run` steps:**
1. Lock. Read the settings (exit 3 if missing). Start time `T` (UTC, `date -u +%Y%m%dT%H%M%SZ`). Generate the id. `folder=<project>/<env>/<T>-<id>`.
2. Only with `CONTENTS=db+files`: `docker exec <POSTGRES_UUID> pg_dump --format=custom --username=<POSTGRES_USER> <POSTGRES_DB> > work/database.dmp` (M3).
3. Per volume: `docker run --rm --pull=missing -v <volume>:/v:ro <helper image> tar -C /v -czf - . > work/<name>.tar.gz` (M4). GNU tar's exit code decides:
   - `0` is success;
   - `1` ("file changed as we read it", or a file removed during the read) is success with a logged warning line. A live volume archived while the backend runs behaves exactly like that, and the archive holds every file that existed for the whole read;
   - `2` or above is a failure.
   Task 1.12 confirms these codes in the pinned image.
4. `rclone copy work/ catalyst-<project>:<folder>/ --config <rclone.conf>`.
5. Verify. The method depends on what the base backend supports, measured at run time: `rclone backend features catalyst-<project>-base:` returns its `Hashes` list (M5).
   - **Without encryption:** with a common hash, `rclone check --one-way work/ catalyst-<project>:<folder>/` compares sizes and hashes. With none, `rclone check --one-way --download` downloads the copy back and compares the bytes.
   - **With encryption:** with a base hash, `rclone cryptcheck --one-way` compares the encrypted file's hash with the local file encrypted with the same nonce (M6). With none, `rclone check --one-way --download` against the crypt remote decrypts the copy as it streams and compares the bytes. `cryptcheck` is never used without a base hash, because it exits 1 on a good copy (`does not support any hashes`, M6).
   - **The cost of hash-less destinations.** S3, Azure, GCS and SFTP with a shell offer `md5`. SFTP without a shell (`ForceCommand internal-sftp`, typical of hosted SFTP) and FTPS offer none, so they are verified by downloading the copy once per run. The download is streamed and compared in memory, and nothing is written to disk. Its cost is a transfer equal to the copy's size on every run. It detects same-size corruption too (M10: `contents differ`, exit 1), and it prints nothing on a clean run. The guide states this cost.
6. Write `work/manifest` (first line `contents <db+files|files>`, then `<bytes> <file>` per file), then `rclone copyto` it last.
7. Remove `work/`, write `last-success`, print `COPY=<id>`.
8. Retention, last:
   - `rclone lsf --dirs-only` of `<project>/<env>/` **through the base remote** (the `remote` value of `catalyst-<project>`), not the used one. The folder names are identical in both modes (`directory_name_encryption = false`), and a crypt remote skips the plain objects of copies written before encryption was switched on (they have no `.bin`), so retention through it would never delete them (object stores) or fail `rmdirs` on every run (SFTP, FTPS). Only folders listed here, in this run, are candidates, so retention never removes a folder that does not exist;
   - keep only names matching `^[0-9]{8}T[0-9]{6}Z-<alphabet>{10}/$`;
   - `python3` computes the cutoff `now - retention_days`;
   - for each expired folder, `rclone delete <folder>/` then `rclone rmdirs <folder>/`, so no empty folder stays on SFTP and FTPS. Both exit 0 with no output on all six remotes (M10). Never `purge`: it prints a versioning `ERROR` with a bucket-limited key (M5, M10).
   A retention failure fails the run (exit 1), after the new copy is complete and recorded.

**`list`**: the matching folders that hold a `manifest` (`rclone lsf`, then `rclone cat <folder>/manifest`, both through the used remote). It prints `<id>\t<T>\t<total bytes>\t<contents>`, newest first. Exit 3 if not configured. A missing manifest reads as empty output (exit 0 on object stores; exit 3, `directory not found`, on SFTP and FTPS), and a folder whose manifest is empty or does not start with `contents <db+files|files>` is skipped: that covers an incomplete copy and a copy written in the other encryption mode. Any other non-zero exit of `rclone cat` is a real failure (a wrong encryption password, the network, credentials): `list` exits 1 with rclone's message and `reading the manifest failed`, and `restore` fails the same way before it touches anything. After switching `encryption`, copies of the previous mode are neither listed nor restorable with the current mode, and retention deletes them by age.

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
| `sftp` | `host`, `port`, `user`, `pass` or `key_pem`, `known_hosts_file = /etc/catalyst/backup/<project>.known_hosts` (the declared `host_key`, written by the role), and `host_key_algorithms = <the key type of the declared host_key>` (for example `ssh-ed25519`; for an `ssh-rsa` key, `rsa-sha2-512 rsa-sha2-256`, space separated, because `ssh-rsa` names the SHA-1 signature current OpenSSH refuses and rclone reads the list space separated). Both are needed. With the file alone, the server offers several key types, rclone negotiates one that the file does not hold, and every connection fails with `knownhosts: key mismatch` (M5). The algorithm comes from the second field of the declared line, so nothing is inferred. rclone then refuses any other host key (M5: `copy` exits 1 before any upload) |
| `ftps` | `host`, `port`, `user`, `pass`, `explicit_tls = true` |

- **One remote name for the script.** `catalyst-<project>` is always the remote the script uses: an `alias` without encryption, a `crypt` with it. The script reads its type for the verification method of decision 5, step 5 (`crypt` uses `cryptcheck` when the base reports a hash), and its `remote` value for retention.
- **Readable layout under encryption.** `filename_encryption = off` and `directory_name_encryption = false` keep the layout of A4 readable at the destination: the date and id stay findable without rclone, and only the contents are encrypted. rclone appends `.bin` to encrypted file names. `list` and `restore` go through the crypt remote, so they see the plain names (retention goes through the base remote, see decision 5, step 8). The cost: file and folder names (project, environment, date, id, volume names) are visible to the destination's operator. They are declared values, not data.
- **No second crypt password (salt).** YAGNI.
- **Secrets reach the 0600 file only on stdin:** CLI memory → `RemoteShellPort.run` stdin (after the `sudo -S` line) → `configure-destination` → `rclone obscure -` stdin → the temp file → `mv -f`.

### 7. Copy identity and layout
- **Id**: 10 characters from `23456789abcdefghjkmnpqrstuvwxyz` (31 symbols, no `0 o 1 l i`; owner answer 2026-10-17). Each byte read from `/dev/urandom` (`od -An -tu1`) is kept only when it is below 248 (= 31 × 8), then taken modulo 31. This rejection sampling keeps every symbol equally likely, and the loop ends after 10 symbols. Entropy: 10 × log2(31) ≈ 49.5 bits.
- **Folder**: `<path>/<project>/<env>/<YYYYMMDDTHHMMSSZ>-<id>/`. The date is the UTC start of the run, so the names sort chronologically, and retention reads the age from them.
- **Contents**: `database.dmp` (only with `db+files`), `<name>.tar.gz` per volume, where `<name>` is the volume's role (`uploads-public`, `uploads-private`), not its uuid-prefixed Docker name. A copy then restores even after the backend application was recreated with a new uuid. The `manifest` comes last. **A copy is complete only with its manifest.** `list`, `restore` and retention's "never delete the new copy" all rely on it.
- **Alternative:** uploading to `<folder>.partial` and renaming. Rejected: a rename is copy-and-delete on S3, Azure and GCS, so it is not atomic there.

### 8. Restore
**The restore runs as one server-side process**: `catalyst-backup restore <identity> <id>`. The CLI opens a per-run Coolify session, passes its token on the script's stdin, and revokes it in `finally`. The script calls Coolify's API itself with the delivery-2 transport: `curl --config -` on `localhost:8000`, the token in the config on stdin, read with the `read` builtin. Steps:
1. Lock (exit 75 when busy). Read the settings. A copy that holds a database while the settings declare none is a normal failure (exit 1, the message is the last stderr line), not exit 3: exit 3 means "not set up". Find `<T>-<id>/` with a `manifest` among the identity's folders, or exit 4 with nothing changed.
2. Empty `restore/`. `rclone copy` the folder into it. Verify it with the rule of decision 5, step 5: `check`/`cryptcheck` against the local files when the base has a hash; otherwise `rclone check --one-way --download`, which costs a second transfer of the copy and writes nothing more to disk. Also check it against the manifest sizes. Under encryption, the copy back also authenticates every block (M6: a tampered file fails with `failed to authenticate decrypted block`).
3. Stop the backend: `POST /applications/<BACKEND_UUID>/stop`, then poll `GET /applications/<uuid>` until its status reports it stopped (M1). From here on, the trap also starts the backend.
4. Only when the manifest records `db+files`: `POST /databases/<POSTGRES_UUID>/imports` with `{"source":"server","path":"<restore>/database.dmp","replace_existing":true}`. Then poll `GET /databases/<uuid>/imports/<id>` until it succeeds or fails (M2). Coolify runs `pg_restore --exit-on-error --single-transaction --clean --if-exists`, so a failure rolls back and leaves the database as it was. A failure exits 1, naming the import, before any volume is touched. A `files` copy skips this step and leaves the database untouched.
5. Per volume: `docker run --rm -i -v <volume>:/v <helper image> sh -c 'find /v -mindepth 1 -delete && tar -C /v -xzpf -' < restore/<name>.tar.gz`. GNU tar running as root restores owners and modes, symlinks included, which closes the BusyBox gap of M4 (task 1.12 confirms it). Nothing lands outside the volume: GNU tar strips a leading `/`, and it skips a member containing `..` or written through a symlink member, which makes it exit 2 (M10). Here any non-zero tar exit is a failure, so an archive with a hostile member fails the restore at that step.
6. Start the backend: `POST /applications/<uuid>/start`, which returns a deployment. Poll it until `finished`, as `catalyst-deploy` does.
7. The trap (`EXIT INT TERM HUP PIPE`), in every case: start the backend if it was stopped and not yet started, then remove `restore/`. The exit code names the first failed step.

**Token abilities: `["deploy","write","read"]`.** `buildSessionTokenCommand` gains an abilities parameter. This is the least privilege M1 and M2 measured:
- stop and start need `deploy`;
- the application and deployment reads need `read`;
- the import route sits behind `write`, and its controller also requires `deploy` for `source: server`, so `["deploy","read"]` gets `403 … write`.

`root` is not used. The token is issued, used and revoked within the restore run. It is never written to disk, and it is revoked in `finally`, like the delivery-2 session. With this token the import status carries no `output`, which Coolify shows only to `root`. A failed import is therefore reported by its status and `exit_code`, and the guide points to the Coolify dashboard for the `pg_restore` messages.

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
| Per-run Coolify restore token (`deploy`, `write`, `read`; measured least privilege, never `root`) | CLI memory and the script's shell variable for one restore; revoked in `finally` | Tinker stdout over SSH → `RemoteShellPort` stdin → the script's `read` → `curl --config -` stdin | The CLI process; the restore process (root) |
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
- GNU tar exit 1 → success with a warning line; exit 2 → failure (exit 1, temp removed, no manifest);
- the verification method chosen from a faked `backend features` answer: `check` with hashes, `check --download` without, `cryptcheck` with a base hash, and `check --download` on the crypt remote without one, both in `run` and in the restore download;
- the failure cleanup: a failure at the dump or an archive runs no `rclone delete`/`rmdirs`; a failure after the upload started removes exactly the new folder;
- retention removes only folders that its own `lsf` listed in the run;
- a restore whose archive holds a hostile member (tar exit 2) fails at the volume step, with the start and the cleanup still run;
- no `ERROR` in the output of a successful run, and no `purge` in any argv;
- every step failing: temp removed, exit 1, no manifest, journal line on stderr;
- retention at 3, 8 and 30 days, plus a foreign folder;
- the busy lock exits 75; a bad subcommand, identity or id exits 2; not configured exits 3;
- `list` order and hidden incomplete copies;
- restore with an unknown id: exit 4 and zero `curl`/`docker` calls;
- the restore call order, with `replace_existing: true`;
- an import failure: start still called, temp removed, exit 1;
- encryption with a base hash uses `cryptcheck`, and without one `check --download`;
- `configure-*` returns `UNCHANGED` and `WRITTEN`, the obscured keys go through stdin, and the file is created `0600`;
- the token never appears in any fake's argv.
Plus `sh -n` and `shellcheck`.

**On servers** (Ansible, systemd, rclone backends, Coolify), since mocha cannot exercise them: measurements M1–M8 first, then task-group verification on Multipass with emulators for all five types, then the owner's public server with one real destination (M9).
- `s3`, `sftp` and `ftps` run end to end through the CLI against MinIO, an SFTP container and an FTPS container, because their declared fields reach those servers.
- Azurite and fake-gcs-server need an emulator endpoint that the declaration does not carry (YAGNI: real Azure and GCS need none). For those two, the measurement uses the CLI-rendered configuration plus one hand-added emulator endpoint line, and runs the shipped script against it. fake-gcs-server also needs a token stub. rclone exchanges the service account's signed JWT at the JSON's `token_uri` before it calls the endpoint, so the test service-account JSON points `token_uri` at a local stub that returns a fixed access token (M5).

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
- [The helper image may be pruned by Coolify's cleanup] → Referenced as `<name>:<tag>@<digest>`, it is stored untagged and survives the cleanup (M4). If it is ever missing, `--pull=missing` pulls it again, and a registry outage at that moment fails the run visibly.
- [Hash-less destinations (FTPS, SFTP without a shell) cost one download of the copy per run] → The download is streamed, nothing is written to disk, and it gives byte-level verification (M10). For large copies the transfer counts against the destination's bandwidth or egress, and the guide states it.
- [A live volume archived while the backend writes] → GNU tar exit 1 is accepted with a warning. A file created or removed during the read may be missing from the copy. This is the same non-atomic behavior as the gap between the database and the files above.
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
- **Measurement setup [task 1.3, 2026-10-18].** Scripts, logs and redacted fixtures live in the session scratchpad (`t1603/`), outside the repository.
  - **VMs (Multipass, arm64).** `t1603-2404` (Ubuntu 24.04.5, 4 CPU / 8 GB / 40 GB, `192.168.252.24`), `t1603-2204` (22.04.5, 1 CPU / 1 GB, `192.168.252.25`), `t1603-2604` (26.04.1, 1 CPU / 1 GB, `192.168.252.23`). Launching the three at once gave the 22.04 instance the 24.04 one's address (both names reached the same VM); it was relaunched alone. The VMs inherit the laptop's time zone (`Europe/Madrid`).
  - **Only the 24.04 VM runs Coolify.** It was provisioned by this branch's built CLI (`pnpm cli:build`): the shipped `ProvisionService` and `CoolifyPlatformAdapter`, driven from a scratch script with the application layer stubbed (24 items changed, 139 s, Coolify 4.4.6). The 22.04 and 26.04 VMs run only M7 and M8, so they were not provisioned. The Coolify resources were created through the API with a root session token, as delivery 2's M3 did, instead of a `catalyst new` + `catalyst add identity` app: project `t1603-probe`, environment `prod`, PostgreSQL `prod-postgres` (`postgres:16-alpine`, PostgreSQL 16.15, database `prod_db`, user `prod_user`), and a docker-image application `prod-backend` (`nginx:1.27-alpine`, port 80, health check `/`) with the persistent storages `uploads-public` and `uploads-private` at `/app/backend/public` and `/app/backend/private` (Docker volumes `<app uuid>-uploads-public|private`). The database holds 26 tables (one `item` table with 1000 rows, 25 tables with 200 jsonb rows each).
  - **Emulators** on the 24.04 VM, every port published on `127.0.0.1` only, credentials generated on the VM (`/root/emu`, `0700`):

    | Type | Image (tag@index digest) | Notes |
    | --- | --- | --- |
    | `s3` | `pgsty/minio:RELEASE.2026-08-04T00-00-00Z@sha256:b6bfe7239bfc83fb90d31612d9704d86039dd714f7904b3f1ad68f211e602372` | The official `minio/minio` repository no longer exists on Docker Hub (`404`); this is a community build of the MinIO server. Bucket `backups` and a credential limited to it (List, Get, Put, Delete, multipart; no `CreateBucket`) made with `pgsty/mc:RELEASE.2026-09-16T00-00-00Z@sha256:cfc83108c3abb371f8fb84d99c1fdc88f8c237e022409b0081fb7c0a3be634dd` |
    | `azure` | `mcr.microsoft.com/azure-storage/azurite:3.37.0@sha256:830430c1da1a2d537e08f3e6764dd1f5ae00cf0346bcaf625b968ec3f0971fd5` | `azurite-blob`, the well-known development account |
    | `gcs` | `fsouza/fake-gcs-server:1.56.1@sha256:797ce226d62f947c009dc40246b30cfb456b8473d8241407f9d6f2c04e4d69ef` | plus a local token stub (see M5) |
    | `sftp`, with a shell | `linuxserver/openssh-server:10.3_p1-r1-ls239@sha256:0f535b0faa7448511b23528165e9fbd4f1fe563b861b3dcaa5ddb0ddbfe2254c` | OpenSSH 10.3p1; `md5sum` present, `sha1sum` absent from the shell's PATH |
    | `sftp`, no shell | the same image plus `ForceCommand internal-sftp` | a typical hosted SFTP account |
    | `ftps` | `alpine:3.24.2@sha256:294b683cb724975bec92580e1e685676bd4b50bda910ddb8c51d4cabeaec77e6` + `pure-ftpd-1.0.54-r0` (Alpine package) | explicit TLS required (`-Y 2`); one container with a certificate signed by a test CA installed in the VM's store (`update-ca-certificates`), one with a self-signed certificate |

    Rejected on the way: `atmoz/sftp:alpine` and `stilliard/pure-ftpd` publish `amd64` only (exec format error on the arm64 VM); `vsftpd-3.0.5-r3` on Alpine exited (code 0) on rclone's second control connection.
  - **Every emulator answers from the VM:** MinIO `/minio/health/live` `200`; Azurite blob endpoint `403` without credentials; fake-gcs `GET /storage/v1/b` `200`; both SSH ports answer `ssh-keyscan` with an `ssh-ed25519` key; FTPS on the trusted port lists with `curl --ssl-reqd` (`226`, `ssl_verify_result=0`), the untrusted port fails with `SSL certificate problem: self-signed certificate`.
- **M1. Application stop and start.** On a Coolify 4.4.6 VM provisioned by this CLI, with a deployed backend:
  - `POST /applications/{uuid}/stop` and `POST /applications/{uuid}/start`: their exact routes, responses and the abilities they need (`deploy` alone, `deploy`+`read`);
  - which field of `GET /applications/{uuid}` shows "stopped", how long it takes, and how many containers remain;
  - that `start` returns a deployment that reaches `finished`, and whether it pulls the `:<env>` tag again.

  **[ANSWERED 2026-10-18, task 1.4]** VM `t1603-2404`, application `prod-backend`, one per-run token per case issued with tinker (`currentTeam` 0) and revoked by id; a separate root token only observed. Fixtures `m1-*`.

  | Call | `["deploy"]` | `["deploy","read"]` | `["root"]` |
  | --- | --- | --- | --- |
  | `POST /applications/{uuid}/stop` | `200 {"message":"Application stopping request queued."}` | `200` | `200` |
  | `POST /applications/{uuid}/start` | `200 {"message":"Deployment request queued.","deployment_uuid":"…"}` | `200` | `200` |
  | `GET /applications/{uuid}` | `403 {"message":"Missing required permissions: read"}` | `200` | `200` |
  | `GET /deployments/{uuid}` | `403`, same message | `200` | `200` |

  - **Routes** (`routes/api.php:290,292` in the container): `POST /applications/{uuid}/start` is `action_deploy` and `POST /applications/{uuid}/stop` is `action_stop`, both behind `api.ability:deploy`. A `GET` on either answers `post_required`.
  - **"Stopped"**: the `status` field of `GET /applications/{uuid}` goes from `running:healthy` to `exited:unhealthy` 3 to 4 s after the stop request (three runs). **No container remains**: `docker ps -a --filter name=<uuid>` is empty, so nothing holds the uploads volumes after the stop.
  - **Start**: the response carries `deployment_uuid`; the deployment goes `in_progress` → `finished` in 11 to 12 s, and the application is `running:healthy` with a new container (`<uuid>-<timestamp>`). The deployment log has the line `Pulling latest images from the registry.`: `start` pulls the image tag again, like a redeploy.
  - `["deploy","read"]` is enough for stop, start and both reads.
  - **Decision (orchestrator, 2026-10-18):** the restore token is `["deploy","write","read"]`, because the import needs `write` (M2). See decision 8.
- **M2. Database import.** On the same VM:
  - `POST /databases/{uuid}/imports` with `source: server`, an absolute host path under `/var/lib/catalyst-backup/` (`0700 root`), and `replace_existing: true`, using a `pg_dump --format=custom` from the same database: the response, the status route and its terminal values, and the abilities needed (`deploy`+`read` vs `root`) for the import and for the status;
  - a dump into a populated database with `replace_existing: true` (rows changed back, rows added since the dump gone) and without it (expected failure and rollback);
  - a deliberately corrupt dump: failure reported, database unchanged;
  - whether Coolify needs read access to the path as its own user, or copies it as root over its SSH to localhost;
  - the 10 GiB limit message;
  - the import with the backend stopped vs running.

  **[ANSWERED 2026-10-18, task 1.5]** VM `t1603-2404`, `prod-postgres` (26 tables, `item` with 1000 rows), dump made per M3 at `/var/lib/catalyst-backup/t1603.prod/work/database.dmp` (directories `0700 root`). "Changed" means 10 rows updated and 5 rows added after the dump. Fixtures `m2-*`.
  - **Abilities.** The route is `POST /databases/{uuid}/imports` behind `api.ability:write` (`routes/api.php:325`), and the controller then requires `deploy` or `root` for `source: server` (`HandlesDatabaseImportsApi`). Measured: `["deploy","read"]` → `403 {"message":"Missing required permissions: write"}`; `["deploy"]` → the same `403`; `["write","read"]` → `403 {"message":"Missing required permissions: deploy. An import from a server path needs a token with the deploy permission."}`; `["deploy","write","read"]` → `202`; `["root"]` → `202`. **`["deploy","read"]` is not enough for the import.** The smallest set that works is `["deploy","write","read"]`. **Decision (orchestrator, 2026-10-18):** the per-run restore token uses exactly that set, never `root` (decision 8).
  - **Response:** `202 {"id":4,"status":"queued","message":"Database import queued.","status_url":"/api/v1/databases/<uuid>/imports/4"}`.
  - **Status:** `GET /databases/{uuid}/imports/{id}` behind `api.ability:read` (`["deploy"]` → `403 … read`). Body `{id, status, exit_code, output, created_at, updated_at, finished_at}`. Values seen: `queued`, then the terminal `finished` (`exit_code` 0) or `error` (`exit_code` 1). `output` is `null` for a `deploy`/`write`/`read` token and holds the `pg_restore` messages for `root`.
  - **`replace_existing: true` into the changed database:** `finished` in 2 to 3 s; afterwards 1000 rows, 0 changed, max id 1000. The changed rows are back and the added rows are gone.
  - **Without `replace_existing`:** `error` in 1 s, `output` `pg_restore: error: could not execute query: ERROR:  relation "item" already exists`. The database kept its changed state (1005 rows, 10 changed): the transaction rolled back.
  - **Corrupt dump** (the dump truncated to half): `error` in 3 s, `output` `pg_restore: error: could not read from input file: end of file`; database unchanged.
  - **Path access:** the import read a `0644` file inside `0700 root` directories. Coolify runs `stat`, `head` and `docker cp <path> <container>:…` on the host through its own SSH session as root (`StartDatabaseImport.php:138-145`, `copyIntoContainer`), so it needs no access as its own user. No `/tmp/database-import*` file remained on the host or in the database container.
  - **Path errors:** a relative path or one with `..` → `422 {"message":"The server path is invalid."}`; a path that does not exist → `500 {"message":"Server Error"}` (not a clean error).
  - **10 GiB:** an empty file → `422 {"message":"The backup file is empty or exceeds the 10 GiB limit."}`. The same branch rejects a file over `MAX_BYTES = 10 * 1024 * 1024 * 1024` (`StartDatabaseImport.php:30,141-142`, read from the source; a 10 GiB dump was not made).
  - **Database stopped:** `422 {"message":"The database must be running before an import can start."}`.
  - **Backend running vs stopped** (simulated, since the test application does not use the database): with only idle connections the import took 3 s, as with none. With a session holding an open transaction that had read `item`, the import waited for it and finished when the transaction ended (44 s, no timeout, then `finished` with the data restored). A backend that keeps a transaction open on a table therefore delays the import; stopping it first (decision 8, step 3) avoids that.
- **M3. `pg_dump` from the Coolify PostgreSQL container.** `docker exec <uuid> pg_dump --format=custom --username <user> <db>`: whether local-socket authentication needs no password inside the `postgres:16-alpine` container, whether the exit code reflects a failure (a wrong database name), and the dump's size and time for the scaffold's database. Also whether `pg_restore --list` reads the dump.

  **[ANSWERED 2026-10-18, task 1.6]** VM `t1603-2404`, `prod-postgres` (PostgreSQL 16.15), the 26-table database of the setup (a stand-in for the scaffold's 26 tables, not the scaffold itself).
  - **No password:** the container's `pg_hba.conf` has `local all all trust` (and `host … 127.0.0.1/32 trust`; `host all all all scram-sha-256` for the network). `docker exec <uuid> pg_dump --format=custom --username=prod_user prod_db > file` exits 0 with no `PGPASSWORD` in the container environment.
  - **Size and time:** 157 457 bytes in 0.08 s. The file starts with `PGDMP`.
  - **Failures exit non-zero with an empty file:** a wrong database → exit 1, `FATAL:  database "no_such_db" does not exist`; a wrong user → exit 1, `FATAL:  role "no_such_user" does not exist`; a wrong container → exit 1, `Error response from daemon: No such container`. Each leaves a 0-byte output file.
  - **`pg_restore --list`** (inside the container, the dump on stdin) exits 0 and lists 82 entries.
- **M4. Volume archive and restore.**
  - `docker run --rm -v <vol>:/v:ro <image> tar -C /v -czf - .` while the backend runs and writes;
  - the extraction with `find -delete` plus `tar -xzpf -`, preserving the owner (the `node` user) and modes, and removing extra files;
  - the helper image and its digest (a minimal image with `tar`, `gzip` and `find`);
  - whether Coolify's scheduled docker cleanup removes that image between runs.

  **[ANSWERED 2026-10-18, task 1.7]** VM `t1603-2404`, volume `<app uuid>-uploads-public` mounted in the running `prod-backend` container. A new named volume's root is `755 root:root` when the image has no such directory, so it was set to `1000:1000` first (the real backend image creates the mount directory as `node`, uid 1000). Files were then written by uid 1000 with modes `0600`, `0640`, `0750`, a symlink, a hidden file and a 2 MB file.
  - **Helper image:** `alpine:3.24.2@sha256:294b683cb724975bec92580e1e685676bd4b50bda910ddb8c51d4cabeaec77e6` (index digest; 13.6 MB on arm64). BusyBox `tar`, `gzip`, `find -mindepth 1 -delete` and `stat` are all present. `docker run --rm --pull=missing <image>@<digest>` pulls it on first use.
  - **Archive while the backend writes:** `docker run --rm -v <vol>:/v:ro <image> tar -C /v -czf - . > file`, five runs while a uid-1000 loop created a file and deleted an older one every few milliseconds. **Every run exited 1** with `tar: ./live/fNNNN.dat: No such file or directory` and `tar: error exit delayed from previous errors`. The archive is still a valid gzip (`gzip -t` passes) holding the other files. A file that disappears between BusyBox tar's directory read and its open makes the step fail; without the deleting writer, the same command exits 0. The `:ro` mount refuses writes (`Read-only file system`). Each archive of about 2.3 MB took 0.2 to 0.3 s.
  - **Restore:** after adding a file and a directory, changing a file and deleting another, `docker run --rm -i -v <vol>:/v <image> sh -c 'find /v -mindepth 1 -delete && tar -C /v -xzpf -' < file` exited 0 in 0.27 s. Mode, owner (`1000:1000`), size and content of every file and directory, and the volume root (`755 1000:1000`), are as at archive time. The added file and directory are gone, and the deleted file is back. **One difference: the symlink comes back owned by `0:0`** (BusyBox tar does not `lchown` symlinks); its target is unchanged. Without `-p` the result is the same, since tar runs as root. The running container sees the restored files at once.
  - **Archive entries outside the volume:** an entry `../evil` is extracted as `evil` inside the target (`tar: removing leading '../' from member names`), and an absolute `/tmp/x` lands as `tmp/x` inside it (`removing leading '/'`). Nothing is written outside `/v`.
  - **Coolify's docker cleanup** (`server_settings`: `docker_cleanup_frequency` `0 0 * * *`, threshold 80, `force_docker_cleanup` true; run by hand with `DockerCleanupJob::dispatchSync(Server::find(0), true)`). Its image step is `docker image prune -f && docker images --format '{{.Repository}}:{{.Tag}}' | grep -v '<none>' | … | docker rmi` (`CleanupDocker.php:225-275`). Control with two unused images: `busybox:musl` pulled by tag **was removed**; the same repository pulled by digest only (`busybox@sha256:…`, listed as `busybox:<none>`) **stayed**. An image referenced as `<name>:<tag>@<digest>` is stored without a tag (listed `alpine:<none>`), so the cleanup's `grep -v '<none>'` skips it, and it is not dangling. Referenced that way, the helper image survives the cleanup; pulled by tag and unused, it is removed, and the next run pulls it again.
  - **Decision (orchestrator, 2026-10-18):** the helper image ships GNU tar instead of BusyBox (decision 4, step 9). The script treats GNU tar exit 1 as success with a warning, and 2 or above as failure (decision 5). GNU tar running as root keeps symlink owners on restore. Task 1.12 confirms both in the chosen image.
- **M5. rclone.**
  - The version to pin, with the `.deb` checksums for amd64 and arm64;
  - `rclone obscure -` reading stdin;
  - per backend, against MinIO, Azurite, fake-gcs-server, an SFTP container (OpenSSH, with and without `md5sum`/`sha1sum` on the server) and an FTPS container (explicit TLS, with a test CA trusted by the VM): which hash `rclone check` uses, or that it falls back to size only;
  - `no_check_bucket` for an S3 credential without `CreateBucket`;
  - `key_pem` with a single-line PEM for SFTP;
  - SFTP with `known_hosts_file` holding the `ssh-keyscan` line: the copy succeeds, and with the server's host key changed it fails before any upload, with the error text the journal will show;
  - the exit code of `check` on a size mismatch;
  - on a real GCS bucket only if the owner's destination is GCS: `bucket_policy_only`.

  **[ANSWERED 2026-10-18, task 1.8, except the real GCS bucket]** VM `t1603-2404`, the emulators of the setup, one rclone configuration in a `0600 root` file shaped as decision 6 renders it, except where noted.
  - **Version:** rclone **v1.75.2** (released 2026-10-09; the latest stable). `.deb` SHA-256, from the release's `SHA256SUMS` and recomputed on the laptop over the downloaded files: `amd64` `efbfe852181f7191eb3c9043ed1ab49c9b2d0ba045c61c926a5da111c939ec5c`, `arm64` `b8ba161d5c837206fad79ff1aabf0a81aa02a5fb164cdbc0ff5db4160aecd278`. On the VM, `sha256sum -c` passed and `apt-get install ./rclone-v1.75.2-linux-arm64.deb` installed `/usr/bin/rclone`; `apt-cache policy` shows only the installed version (no repository origin).
  - **`rclone obscure -`** reads the clear value on stdin (exit 0). The output differs between two runs over the same input (random IV), and `rclone reveal` returns the input. A trailing newline on stdin is dropped.
  - **Hashes and `check --one-way`** (three files, 3 MB, 1 MB and 18 bytes):

    | Backend | `Hashes` (`backend features`) | good copy | one file shorter | same size, different bytes |
    | --- | --- | --- | --- | --- |
    | MinIO (`s3`) | `md5` | exit 0 | exit 1, `sizes differ` | exit 1, `md5 differ` |
    | Azurite (`azure`) | `md5` | exit 0 | exit 1, `sizes differ` | exit 1, `md5 differ` |
    | fake-gcs (`gcs`) | `md5` | exit 0 | exit 1, `sizes differ` | exit 1, `md5 differ` |
    | SFTP with a shell | `md5`, `sha1` | exit 0 | exit 1, `sizes differ` | exit 1, `md5 differ` |
    | SFTP without a shell | none | exit 0 | exit 1, `sizes differ` | **exit 0** (not detected) |
    | FTPS | none | exit 0 | exit 1, `sizes differ` | **exit 0** (not detected) |

    Without hashes, `check` compares sizes only, and on every run (also a clean one) it prints `ERROR : No common hash found - not using a hash for checks` and `N hashes could not be checked` to stderr while exiting 0. With a bucket-limited S3 credential, `rclone purge` prints `ERROR : … Failed to read versioning status, assuming unversioned: … GetBucketVersioning … 403` and exits 0. `lsf --dirs-only`, `cat` and `purge` work on all six. Retention without `purge` (`rclone delete` plus `rclone rmdirs`) is measured in M10: it prints no `ERROR` on success on all six. Correction from M10: on FTPS the "same size, different bytes" row was never uploaded. A plain `copyto` of a same-size file skips it, because the FTP backend keeps no modification time, so it compares size only. A size-only check would not have detected the change anyway.
  - **`no_check_bucket`** with the bucket-limited MinIO credential: with `no_check_bucket = true` the upload exits 0; without it, every attempt fails with `CreateBucket … StatusCode: 403` and the copy exits 1.
  - **`key_pem`**: the OpenSSH `ed25519` private key on one line with its newlines written as `\n` (406 characters) authenticates against the SFTP server with no `pass`.
  - **SFTP `known_hosts_file` with the `ssh-keyscan` line** (`[127.0.0.1]:2201 ssh-ed25519 AAAA…`, one line, three fields): **with only the fields of decision 6, every connection fails with `couldn't connect SSH: ssh: handshake failed: knownhosts: key mismatch`**, although the key is the server's. The server offers `ecdsa-sha2-nistp256`, `ssh-rsa` and `ssh-ed25519`, and rclone negotiates a host key type other than the one in the file. It connects when the configuration also has `host_key_algorithms = ssh-ed25519` (the type of the declared line), or when the file holds every type `ssh-keyscan` prints. **Decision (orchestrator, 2026-10-18):** the renderer sets `host_key_algorithms` to the key type of the declared line (decision 6).
  - **SFTP host key changed** (the container recreated with new host keys, `host_key_algorithms = ssh-ed25519` set): `rclone copy` exits 1 before any upload with `CRITICAL: Failed to create file system for "<remote>:<path>": NewFs: couldn't connect SSH: ssh: handshake failed: knownhosts: key mismatch`, and the server holds no file afterwards. With the new `ssh-keyscan` line in the file, the next copy exits 0.
  - **FTPS explicit TLS:** `type = ftp`, `explicit_tls = true`: copy, check, list, read and purge work against the server whose certificate the VM's CA store trusts. Against the self-signed certificate: exit 1, `tls: failed to verify certificate: x509: certificate signed by unknown authority`.
  - **Azurite and fake-gcs with the rendered configuration:** Azure needs only the added `endpoint = http://127.0.0.1:10000/devstoreaccount1` line. GCS with `service_account_credentials = <minified JSON>` (1933 characters, accepted on one line) plus `endpoint = http://127.0.0.1:4443/storage/v1/` still exchanges the service account's signed JWT at the JSON's `token_uri` before calling the endpoint, so the emulator run also needs a `token_uri` that answers (here a local stub that returns a fixed access token; it received the `assertion` requests). `bucket_policy_only = true` was accepted by the emulator; its effect on a real bucket is not measured.
- **M6. rclone crypt.** `crypt` over the base remote with `filename_encryption = off`: the names at the destination (`.bin` suffix), `rclone cryptcheck` on a good and on a tampered file, `copy` back and decryption, and a wrong password failing visibly.

  **[ANSWERED 2026-10-18, task 1.9]** VM `t1603-2404`, rclone v1.75.2, `type = crypt`, `remote = <base>:<bucket>/<path>`, `password = <obscured>`, `filename_encryption = off`, `directory_name_encryption = false`, over each of the six emulator remotes of M5.
  - **Names at the destination** (MinIO base, folder `p/e/20261018T000000Z-abcdefghjk/`): `database.dmp.bin` (3 000 768 bytes for 3 000 000), `manifest.bin` (66 for 18), `uploads-public.tar.gz.bin` (1 000 288 for 1 000 000). The folder names are unchanged. Through the crypt remote, `lsl` shows the plain names and sizes, and `lsf --dirs-only` returns `20261018T000000Z-abcdefghjk/`.
  - **Content unreadable at the destination:** every `.bin` file starts with `RCLONE\0\0`; the archive's gzip magic (`1f 8b`) is absent.
  - **`cryptcheck --one-way`** on the good copy: exit 0, `3 matching files` (MinIO, Azurite, fake-gcs, SFTP with a shell). With one byte flipped in `database.dmp.bin` at the base (same size): exit 1, `database.dmp: hashes differ`. A plain `check` against the crypt remote compares sizes only (`No common hash found`) and exits 0.
  - **`cryptcheck` on a base without hashes** (SFTP without a shell, FTPS): **exit 1 on a good copy**, `Failed to cryptcheck: <base> does not support any hashes`. `cryptcheck` needs a hash on the base remote; it never falls back to sizes. **Decision (orchestrator, 2026-10-18):** the verify step picks its method from `backend features` at run time (decision 5, step 5).
  - **Copy back with decryption:** `rclone copy <crypt>:<folder>/ <dir>` exits 0 and all three files are byte-identical to the originals. The tampered file fails the copy back with `failed to authenticate decrypted block - bad password?` (exit 1).
  - **Wrong password:** `lsf` still lists the plain names (filename encryption is off), while `cat` and `copy` exit 1 with `failed to authenticate decrypted block - bad password?`, and `cryptcheck` exits 1 (`3 errors while checking`).
- **M7. systemd.**
  - `systemd-analyze calendar` on Ubuntu 22.04, 24.04 and 26.04: the exit code and output for `*-*-* 03:00:00`, `daily`, `every night` and an empty string;
  - a timer `catalyst-backup-alpha.prod.timer` with `Unit=catalyst-backup@alpha.prod.service`, where `%i` passes `alpha.prod` and an identity with `-` unchanged and `%I` does not;
  - a failed oneshot run in `journalctl -u catalyst-backup@<identity>` and in `systemctl list-timers`;
  - the role's check-mode drift for a changed `OnCalendar`.

  **[ANSWERED 2026-10-18, task 1.10, except the check-mode drift]** VMs `t1603-2204` (systemd 249.11), `t1603-2404` (255.4) and `t1603-2604` (259.5), with a probe service in place of the script. The three releases behave the same.
  - **`systemd-analyze calendar -- '<expr>'`:**

    | Expression | Exit | Output |
    | --- | --- | --- |
    | `*-*-* 03:00:00` | 0 | `Normalized form: *-*-* 03:00:00`, `Next elapse: … CEST`, `(in UTC): …`, `From now: …` |
    | `daily` | 0 | `Original form: daily`, `Normalized form: *-*-* 00:00:00`, … |
    | `every night` | 1 | `Failed to parse calendar specification 'every night': Invalid argument` |
    | empty string | 1 | `Failed to parse calendar specification '': Invalid argument` |
    | `daily` + newline + `weekly` | 1 | the same message, split over two lines |

    Without `--`, an expression starting with `-` is read as an option (`systemd-analyze: invalid option -- '1'`, exit 1). The error is on stderr and its first line names the expression, as decision 4's message needs.
  - **`%i` vs `%I`** (`ExecStart=… %i %I`, timers `<prefix>-<identity>.timer` with `Unit=<prefix>@<identity>.service`): `alpha.prod` → `%i` `alpha.prod`, `%I` `alpha.prod`; `alpha-beta.prod-2` → `%i` `alpha-beta.prod-2`, `%I` `alpha/beta.prod/2`; `my-app.qa-eu` → `%i` `my-app.qa-eu`, `%I` `my/app.qa/eu`. `%i` passes the identity unchanged; `%I` turns every `-` into `/`. The instance name needs no escaping (`systemctl start <prefix>@alpha-beta.prod-2.service` works as written), and each timer reports its `Unit=` and next elapse.
  - **A failed oneshot**, started by its timer (`OnCalendar` one minute ahead; it fired 7 to 12 s after the minute, within the default `AccuracySec=1min`): `journalctl -u <prefix>@fail.prod.service` shows the script's stdout and stderr lines under the `SyslogIdentifier`, then `Main process exited, code=exited, status=1/FAILURE`, `Failed with result 'exit-code'`, `Failed to start …`. `journalctl -u '<prefix>@*'` matches every instance, and `journalctl -t <identifier>` shows only the script's lines. The service shows `Result=exit-code`, `ExecMainStatus=1`, `ActiveState=failed`, and `systemctl --failed` lists it. `systemctl list-timers` shows the `LAST` trigger time and `PASSED`, never the result; the timer itself keeps `Result=success`. A manual `systemctl start` does not set the timer's `LAST`.
  - **Not measured here:** the role's check-mode drift for a changed `OnCalendar` needs the role, which does not exist yet; task 9.2 covers it.
- **M8. Ubuntu 26.04 coreutils.** On 26.04 (uutils): `mv -f` over an existing file, `mktemp`, `od -An -tu1 -N` on `/dev/urandom`, `umask 077` file creation, `find -mindepth 1 -delete` on the host if used, and `flock -n -E 75`.

  **[ANSWERED 2026-10-18, task 1.11]** VM `t1603-2604` (Ubuntu 26.04.1), with 22.04 and 24.04 run as controls. `/bin/sh` is `dash` on all three.
  - **Implementations on 26.04:** `mktemp`, `od`, `date` and `sha256sum` are uutils coreutils 0.10.0 (`/usr/lib/cargo/bin/coreutils/*`); `mv` is GNU coreutils 9.7 (`/usr/bin/mv` → `gnumv`); `find` is GNU findutils 4.10.0; `flock` is util-linux 2.41.3; Python 3.14.4. On 22.04 and 24.04 everything is GNU (coreutils 8.32 and 9.4).
  - **All pass on all three releases:** `mv -f new old` over an existing `0600` file and over a `0400` file (exit 0, the new content); `mktemp -d` (`drwx------`) and `mktemp <dir>/f.XXXXXX` (`-rw-------`); `od -An -tu1 -N 16 /dev/urandom` (16 decimal values on one line, exit 0; `-N 40` gives 40 words); `umask 077` then `>` creates `-rw-------` and `mkdir` `drwx------`, in bash and in `sh -c`; `find <dir> -mindepth 1 -delete` empties the directory (hidden files and nested directories included) and keeps it; `exec 9>"$lock"; flock -n -E 75 9` gives exit 0 to the holder, **75** to a second `sh` while the lock is held, and 0 after release; `date -u +%Y%m%dT%H%M%SZ`; `sed -n 's/^KEY=\(…\)$/\1/p'` with a `\|` alternation.
  - **The copy-id draft** (decision 7) ran under `sh` on all three: `od -An -tu1 -N 16`, keep bytes below 248, `% 31`, `cut -c` into the alphabet, 10 symbols (for example `wuzrbetuz7`).
  - **The delivery-2 lesson, confirmed:** `install -m 0600 /dev/stdin <existing file>` fails on 26.04 (`install: No such file or directory`, exit 1, the old content kept) and works on 22.04 and 24.04. Decision 5 uses a temp file plus `mv -f`, which works; decision 5 needs no change.
- **M10. GNU tar helper image and quiet deletion [task 1.12].** On the 24.04 VM, with the GNU tar image chosen for decision 4:
  - its tar's exit code is `1` when a file changes or is removed during the archive (the M4 writer loop), `0` without the writer, and `2` or above for a fatal error such as an unreadable volume;
  - on extraction as root, a symlink keeps its `1000:1000` owner, and regular files keep their owner and mode;
  - the image's index digest, pinned in the script as `<name>:<tag>@<digest>`, survives Coolify's docker cleanup;
  - with the bucket-limited MinIO key, `rclone delete` plus `rclone rmdirs` on an expired copy folder removes it and prints no `ERROR`, on the six emulator remotes. Otherwise, record the deletion that prints none.

  **[ANSWERED 2026-10-18, task 1.12]** VM `t1603-2404`, the M4 volume (root `755 1000:1000`) and the six emulator remotes of M5. Scripts `m10-*.sh` in the scratchpad.
  - **Image:** `debian:trixie-20261005-slim@sha256:a29215f6a35e51e22adffa17f89e9d2ef06214e64a2bad10d765c46aea49f11f`, the index digest of `trixie-slim` on 2026-10-18. Its platforms include `amd64` and `arm64/v8`, plus 386, arm/v5, arm/v7, ppc64le, riscv64 and s390x. It ships GNU tar 1.35, gzip 1.13 and GNU findutils 4.10.0, and is 142 MB on arm64.
  - **Exit codes:**
    - **No writer:** `tar -C /v -czf - .` exits 0 with empty stderr.
    - **Writer** that creates a file and deletes an older one every few milliseconds (5 runs): **exit 1 every time**. Each run printed 12 to 17 lines `tar: ./live/fNNNN.dat: File removed before we read it` and one `tar: ./live: file changed as we read it`. The archive is valid (`gzip -t`).
    - **Fatal errors, exit 2:**
      - unreadable files, tar run as uid 65534: `tar: ./a/b: Cannot open: Permission denied` … `tar: Exiting with failure status due to previous errors`;
      - a missing source directory: `tar: /v/nope: Cannot open: No such file or directory`, `tar: Error is not recoverable: exiting now`;
      - a full target (extraction into a 1 MB tmpfs): `Cannot write: No space left on device`, `Wrote only 3072 of 10240 bytes`;
      - a truncated archive: `tar: Unexpected EOF in archive`.
  - **Restore as root:** `find /v -mindepth 1 -delete && tar -C /v -xzpf -`, after a file was added, one changed, one deleted and a directory added, exits 0. Every file, directory, the volume root **and the symlink** come back with owner `1000:1000` and their modes, sizes and contents (the symlink: `777 1000:1000 -> a/one.txt`), and the extra entries are gone. This closes the M4 BusyBox gap. The archive records `1000/1000` with no user names, since the image has no user 1000. `--numeric-owner` on both sides gives the same result, so it is not needed.
  - **Archive members that point outside the target** (an archive crafted with Python, because a tar on the host strips such names when it creates the archive):
    - `../evil-dotdot` and `a/../../evil-mid` are skipped (`Member name contains '..'`);
    - `/tmp/evil-abs` lands as `tmp/evil-abs` inside the target (`Removing leading '/'`);
    - a member written through a symlink member `escape -> /tmp` is refused (`Cannot open: Not a directory`).
    
    Nothing is written outside the target. Any skipped member makes the extraction **exit 2** (`Exiting with failure status due to previous errors`). GNU tar's defaults are enough, and no extra flag is needed.
  - **Coolify's docker cleanup** (`DockerCleanupJob`, run by hand) keeps the image pulled by `<name>:<tag>@<digest>`. It is listed `debian:<none>`, so the cleanup's `grep -v '<none>'` skips it.
  - **Retention without `purge`**, on the six remotes. The folders `<OLD>` and `<NEW>` are copy folders, and `2026A` is a foreign folder:
    - `rclone delete <remote>:<path>/p/e/<OLD>/` exits 0 with no output on all six. On MinIO, Azurite and fake-gcs, the folder is gone after `delete`, since object stores have no empty folders. On both SFTP remotes and on FTPS, an empty folder remains.
    - `rclone rmdirs <remote>:<path>/p/e/<OLD>/` then exits 0 with no output, and the folder is gone on all six. `rclone rmdirs <parent> --leave-root` also works (exit 0, no output). It removes every empty folder under the parent and keeps the parent.
    - **A missing folder** behaves differently by backend. On the object stores, `delete` and `rmdirs` exit 0 silently. On both SFTP remotes and on FTPS, they **exit 3** after three attempts, printing `ERROR : error listing: directory not found` (6 `ERROR` lines for `delete`, 9 for `rmdirs`).
    - The bucket-limited MinIO key needs nothing more. `purge` on the same key still prints the `GetBucketVersioning … 403` `ERROR` (exit 0).
  - **Quiet verification on a clean run:**
    - **With a common hash, no `ERROR` line:** `check --one-way` and `check --one-way --size-only` on MinIO, Azurite, fake-gcs and SFTP with a shell; `cryptcheck --one-way` over those four bases.
    - **`--size-only` does not silence the line.** On SFTP without a shell, on FTPS, and against **every crypt remote** (whatever the base), `check --one-way --size-only` still prints `ERROR : No common hash found - not using a hash for checks` while exiting 0. `-q` does not remove it either.
    - **What prints none there:**
      - `rclone check --one-way --download` exits 0 with no output on all of them. It downloads the copy back and compares the bytes, and it detects a same-size change (`ERROR : database.dmp: contents differ`, exit 1) on SFTP, FTPS and crypt remotes.
      - The sizes from `rclone lsjson`, compared by the script, also print nothing.
    - `cryptcheck` on a base without hashes still exits 1 (`does not support any hashes`), as in M6.
  - **Decisions (orchestrator, 2026-10-18):**
    - hash-less remotes are verified with `check --one-way --download`, in `run` and in the restore download (decision 5, step 5);
    - the failure cleanup removes the destination folder only if the run started uploading to it, and retention removes only folders it listed in the same run (decision 5);
    - the helper image is pinned as above (decision 4);
    - retention uses `delete` plus `rmdirs` on each listed expired folder;
    - a skipped hostile member fails the extraction (exit 2), which decision 8 already treats as a failure.
- **M9. Restore end to end on the owner's public server**, with one real destination that the owner names (task 1.2: SFTP at the owner's storage provider): provision, a scheduled copy at a near schedule, nothing left on the server, `list`, a data change (a row and an uploaded file), then `restore` of the copy, the row and the file as in the copy, and the backend healthy. Also the durations of a run and a restore.
- **Verification [tasks 9.1-9.4, 2026-10-18].** VM `t1603-2404` (Ubuntu 24.04, Coolify 4.4.6, the emulators of the measurement setup). Scripts `t91.sh` … `t94scan.sh` and the console log `g9/console.log` are in the session scratchpad (`t1603/`), outside the repository.
  - **Setup.**
    - **CLI:** this branch at `b9d086004`, built and packed with `npm pack --ignore-scripts` (prepack would rewrite `README.md`), then installed from the tarball into a scratch prefix. `dist` and `oclif.manifest.json` were deleted afterwards.
    - **What runs as shipped:** `catalyst backup list|run|restore` and `catalyst provision audit` run from the installed binary.
    - **What is stubbed:** `catalyst provision` runs the installed command class through a scratch runner (`pack/prefix/run-provision.mjs`, the group-7 pattern). It stubs only `ensureApplications`, the layer that would create the applications and write GitHub secrets, which returns the uuids of applications that already exist. The server layer (Ansible with the `backup` role), `readBackupSecrets` and `CoolifyBackupAdapter` are the shipped code.
    - **Backends:** stand-ins created through the Coolify API. `nginx:1.27-alpine` with the two uploads volumes (owner 1000) serves `/api/health` (`200`, a Coolify file storage) and uses it as its health check. Projects `t1603`/`rst` (with PostgreSQL), `alpha` (its own PostgreSQL) and `beta` (no database).
    - **Secrets** were read into environment variables inside each script process and never printed. The SFTP key and the GCS service-account JSON are throwaway emulator files (`0600`) named by the `*_FILE` variables.
  - **9.1, every type, without and with `encryption: true`:** MinIO (`s3`), SFTP without a shell (password), SFTP with a shell (`CATALYST_BACKUP_SFTP_KEY_FILE`), FTPS (pure-ftpd, trusted test CA), Azurite and fake-gcs. For the last two, after `provision` the rendered `<project>.rclone.conf` got one hand-added `endpoint = …` line (fake-gcs: plus the local token stub named by the JSON's `token_uri`). Per case:
    - `provision` exits 0 and reports `backup: wrote the destination configuration of <project>` and `backup: wrote the backup settings of prod`.
    - The timer is `active`, with `OnCalendar=*-*-* 04:15:00` as its next elapse. `<project>.rclone.conf` and `<project>.prod.conf` are `600 root`.
    - `catalyst backup run` exits 0, prints `COPY=<id>` and holds no `ERROR` line. The destination holds `<project>/prod/<YYYYMMDDTHHMMSSZ>-<id>/` with `database.dmp`, `uploads-public.tar.gz`, `uploads-private.tar.gz` and `manifest`, with `.bin` added under encryption.
    - `/var/lib/catalyst-backup/<identity>/` holds only `last-success`.
    - `catalyst backup list` shows the copy (`db+files`, 2.8 MiB).
    - **With encryption:** every file at the destination starts with `RCLONE\0\0`, and the archive has no gzip magic (`52 43`). `catalyst backup restore` exits 0, and the backend is `running:healthy` with `/api/health` `200`.
    - **The same job through `systemctl start catalyst-backup@<identity>.service`:** exit 0, a journal of 10 to 14 lines with 0 `ERROR` lines, ending `Deactivated successfully` / `Finished …`.
    - **Verification command**, sampled from `ps -eo args` on the VM:
      - `rclone check --one-way` on MinIO, Azurite, fake-gcs and SFTP with a shell;
      - `rclone cryptcheck --one-way` on the same four with encryption;
      - `rclone check --one-way --download` on SFTP without a shell and on FTPS, with and without encryption.
    - rclone's NOTICE summary reaches the journal as `INFO+2: … 0 differences found` / `… N matching files` (plus empty lines), with no `ERROR`.
  - **Defect D1 (`backup list`):** the CLI fails the whole command (exit 2, `The backup script printed an unexpected copy list.`) when any folder of the identity lacks a readable `manifest`.
    - **Cause:** `rclone cat <folder>/manifest` exits 0 with empty output when the object does not exist, so the script's `|| continue` never fires. It prints `<id>\t<T>\t0\t` with no contents, and the CLI rejects the row.
    - **Measured three ways, on two backends:**
      - an incomplete folder (only `database.dmp`) on fake-gcs;
      - a destination switched from plain to `encryption: true` that still holds plain copies (MinIO);
      - the reverse switch (MinIO).
    - **Consequence:** decision 5's "a folder without a manifest is never listed" does not hold. A copy in progress (a scheduled run while someone lists) or a failed run whose cleanup could not delete the folder breaks `list`.
    - `restore` of such an id still exits 4 with nothing changed, because it requires a `contents` line.
    - From here on 9.1 used one project per mode (`<base>` and `<base>e`).
  - **9.2** (project `sftpn`, SFTP without a shell, unless noted):
    - **Second `provision`:** `0 item(s) changed` and `0 application item(s) changed`.
    - **Schedule 2 minutes ahead:** the timer fired at `03:18:01`, `last-success` moved to the new id, and the journal has 14 lines, 0 `ERROR`, `COPY=6ncx5uvm76`, `Finished`.
    - **A writer creating and deleting files in `uploads-public` during `backup run`:** exit 0 with `warning: files of uploads-public changed while they were archived`.
    - **Dump failure** (`POSTGRES_DB=no_such_db` written by hand into the settings): the CLI exits non-zero with `catalyst-backup: database dump failed.` and 0 `ERROR` lines. The sampler saw 0 rclone processes for the project, and the SFTP server logged 0 sessions. The work directory is gone.
    - **Destination stopped (`docker stop emu-sftp`):** the unit fails (`Result=exit-code`, status 1), and the journal has `catalyst-backup: upload failed` and rclone's `connection refused` lines. The work directory is gone, and `list` shows the same 4 copies as before.
    - **Invalid schedule** (`every night`, new project `badsch`): `provision` exits 1 with `backup schedule of badsch.prod "every night" is not valid: Failed to parse calendar specification 'every night': Invalid argument. Fix environments.prod.backups.schedule in aurora.yaml.`, and no `catalyst-backup-badsch.prod.timer` exists.
    - **Host key changed** (SFTP container recreated):
      - the unit fails after `uploading the copy`, with `knownhosts: key mismatch` in the journal;
      - 0 files reach the server, and the work directory is gone;
      - `provision audit` still prints the previous last success (`9qt6dv84wk`);
      - after declaring the new `ssh-keyscan` line, `provision` reports 1 item (the `known_hosts` file), and the next `backup run` exits 0.
    - **`OnCalendar` edited by hand:** `provision audit` exits non-zero with `drift in backup: Write the backup timers`. `provision` restores `*-*-* 04:15:00`, and the next audit says `No drift`.
    - **`backups` block removed:** `provision` reports `Stop the timers of the unscheduled identities` and `Remove the timer files …`. The timer file is gone and the timer `inactive`, and the copy folders at the destination are unchanged.
    - **Audit and the last copy** (new project `fresh`): before its first copy the audit prints `no successful copy yet`; after it, `last successful backup 2026-10-18T01:20:50.000Z (ewvz8nzyka)`. The audit exit code is 0 both times.
  - **9.3:**
    - **`db+files` copy (project `rst`):** after the copy, the first row was changed, a file added and `keep-b.txt` deleted. `catalyst backup restore` printed downloading, stopping, importing, restoring both volumes, starting, then `Restored copy …`, with exit 0. The row is back, the added file is gone, and `keep-b.txt` is back as `600 1000:1000`. The backend is `running:healthy` (Coolify) with `/api/health` `200`, and no restore directory remains.
    - **Unknown id** `2222222222`: exit non-zero, `There is no complete copy 2222222222 for prod.`. The same container keeps running, and the state is unchanged. A malformed id is rejected by the CLI before any remote call.
    - **Corrupt dump** (the copy's `database.dmp` replaced at the emulator by a same-size file with its first 4 KiB zeroed, so verification and manifest sizes pass): the restore exits non-zero after the import failed. The database (changed row) and the volumes (a marker file) are unchanged. The trap restarted the backend (`running:healthy`, `/api/health` `200`) about 12 s after the command returned, and no restore directory remains.
    - **Defect D2:** the CLI reports `catalyst-backup: starting the backend again.` instead of the failed step. The script prints `database import failed` and then, from its trap, `starting the backend again`, and the CLI shows only the last stderr line. Decision 8 and the guide say the error names the failed step.
    - **Observed, not a product claim:** the trap's start is not awaited, so the command returns while the backend is still deploying. A second restore started at once (my first pass) stopped that deployment; Coolify then failed it (`no such object` in the health check), and the second restore reported `start failed` although its data was restored. Waiting for the backend avoided it.
    - **`files` copy (project `beta`, no database):** the settings hold `CONTENTS=files` and no `POSTGRES_*`. `run` archives only the volumes, and `list` shows `files`. `restore` printed no import step, restored the volume (the added file gone, `keep-b.txt` back as `600 1000:1000`), and left both databases on the VM unchanged; the backend is healthy.
  - **9.4:**
    - **Two projects, one schedule:** `alpha` (`db+files`, MinIO, encrypted) and `beta` (`files`, MinIO) were both scheduled at `03:35:00`. `beta`'s `provision` left `alpha`'s timer file, `rclone.conf`, `prod.conf`, `last-success` (mtimes, modes, owners) and the timer's `ActiveEnterTimestamp` and calendar byte-identical.
    - **Both jobs ran:** both started at `03:35:02`, both logged `COPY=` and `Finished` at `03:35:03` with 0 `ERROR` lines, and both `list` the new copy. An encrypted run and restore of `alpha` exit 0.
    - **Secret scans over all of 9.1-9.4:**
      - **Scanned:** `ps -eo args` sampled every 0.2 s on the laptop (4.08 M lines) and every 0.05 s on the VM (4.97 M lines, after the first 9.1 case at 0.2 s); the console output (2217 lines); every `aurora-deploy.log`; and the VM journal since the start (22 477 lines).
      - **Zero occurrences of:**
        - the S3 access and secret keys;
        - the FTPS password;
        - a body line of the SFTP private key;
        - a body line of the GCS service-account key;
        - the Azurite key;
        - the encryption password of the final run (a fresh `provision`, `run`, `restore` and timer run of `alpha` in the scanning process);
        - anything shaped like a Coolify token (`<id>|<40+ chars>`).
      - **The SFTP password** appears 3 times, all in the VM sampler, all in the `docker run … -e USER_PASSWORD=…` of the test harness that recreated the emulator in 9.2. It is never in a product process, log or journal line.
      - **Limit:** the encryption passwords of the 9.1 runs lived only in their own processes, so they could not be searched afterwards.
      - The samplers caught 2261 laptop lines of `catalyst backup restore`, 6078 VM lines of `catalyst-backup restore` and 95 of `curl … --config -`.
  - **Review corrections** (measured on the VMs after the review of delivery 3):
    - **`rclone cat` of a missing file on SFTP** (`atmoz/sftp`): in an existing folder and in a missing one it exits **3** with `ERROR : error listing: directory not found`, where the object stores exit 0 with empty output. The script reads both as "no manifest" and fails on any other exit, so an incomplete copy never fails `list`, and a wrong password (exit 1) does.
    - **`ssh-rsa` host key** (RSA key from `ssh-keyscan -t rsa` against the SFTP emulator, OpenSSH 9.6 server): `host_key_algorithms = ssh-rsa` fails (`no common algorithm for host key; we offered: ["ssh-rsa"], peer offered: [... "rsa-sha2-512" "rsa-sha2-256"]`); `rsa-sha2-512,rsa-sha2-256` fails too (rclone treats a comma list as one name); **`rsa-sha2-512 rsa-sha2-256`** (space separated) connects, and `copyto` and `deletefile` exit 0 against the same `ssh-rsa` known_hosts line.
    - **`provision audit` on a clean 22.04 VM** (no rclone, no timer, no bundle before): before the fix the playbook in check mode aborted at `Install the pinned rclone package` (`Could not open file /var/cache/catalyst-rclone-…deb`), and with that task fixed it aborted at `Enable and start the backup timers` (`Could not find the requested service catalyst-backup-<identity>.timer`). After the fix it reports `rclone 1.75.2 is not installed.`, the script, the directories, the service template and the timer file as drift, and ends `failed=0`, exit 0.
- **Final run [task 9.5, 2026-10-18].** The owner's public server `194.164.160.215` (Ubuntu 26.04 amd64, Coolify 4.4.6), the deployed project `catalyst-final` (`prod`, `db+files`), and the owner's HiDrive account as a real SFTP destination (password, no encryption). The CLI is this branch at `9737097da`, packed with `npm pack` and installed from the tarball into a scratch prefix; every command ran from that binary, as the guide shows.
  - **Destination:** the host is `sftp.hidrive.ionos.com`. The host the owner named first, `ftp.hidrive.ionos.com`, is HiDrive's FTP host and resets SSH connections before the banner. The ED25519 key read from the laptop and from the server is the same, and its fingerprint `SHA256:RZwN5ypH59Jssd3qVhuAnCn3fEtveYCrF24igD8QDBs` matches the one STRATO, HiDrive's operator, publishes.
  - **`provision`:** exit 0 in 41 s, 11 server items (rclone, the script, the unit, the host key file, the timer) and the two backup application items. A second `provision`: 33 s, `0 item(s) changed` and `0 application item(s) changed`. The other project's deploy entry on the server stayed.
  - **Scheduled copy** (`*-*-* 16:30:00`): the unit ran from 16:30:10 to 16:30:21 (11 s, the helper image pull included), `Result=success`. The journal: `0 differences found`, `3 matching files`, `COPY=gjavrkzncs`, `applying the retention`, `Finished`. Afterwards the identity's state directory held only `last-success`, and no temp file was left.
  - **`catalyst backup list`:** 3 s, `gjavrkzncs  2026-10-18 16:30:10  75.7 KiB  db+files`.
  - **Restore:** the owner added an `iam_tag` row (`probe row: 1`) and the file `probe-9-5.txt` to `uploads-public`. `catalyst backup restore --copy gjavrkzncs` exited 0 in 29 s and printed every step. Afterwards `probe row: 0`, the volume held only the file of the copy, `/api/health` at the public URL answered `200`, nothing was left on the server, and only the three deploy tokens remained in Coolify.
  - **Incident, outside the backup path:** the first restore failed at `start failed` with the backend stopped (`503`), after the download, the import and the volumes had succeeded. Coolify's start of a docker-image application pulls the image again, and GHCR refused the server's stored credential (`error from registry: denied`; a manual `docker pull` failed the same way). After a new `CATALYST_GHCR_TOKEN` and `provision`, the next restore succeeded. The guide now names this cause and the recovery.
  - **Guide correction:** `ssh-keyscan` also prints a `# <host>:22 SSH-2.0-…` comment line on stdout, so the guide's `host_key.txt` held two lines. The guide now uses `ssh-keyscan -q`, which prints only the key lines.
  - **Not measured in this run:** a secret scan (9.4 covers it on the VMs) and an encrypted copy to HiDrive.
