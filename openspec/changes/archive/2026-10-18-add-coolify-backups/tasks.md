## 1. Setup, owner questions and measurements (before any dependent code)

- [x] 1.1 Run `pnpm --dir packages/cli install` in the worktree, then `pnpm cli:test`. Verify that the existing suites are green before any change, and record the baseline (passing count, lint errors and warnings) in the task log
- [x] 1.2 Ask the owner which real destination (type and account) M9 uses on the public server (Q1–Q3 are DECIDED, design.md Open Questions). Verify that the answer is recorded under design.md M9. Owner answer (2026-10-18): SFTP at his storage provider (recorded under M9)
- [x] 1.3 Prepare the measurement VMs: Multipass Ubuntu 22.04, 24.04 and 26.04, each provisioned by this branch's built CLI through delivery 2 (a `catalyst new` + `catalyst add identity` project with `back.database`, deployed). On the 24.04 VM, run the emulators as containers: MinIO, Azurite, fake-gcs-server, an OpenSSH SFTP server, and an FTPS server with explicit TLS whose test CA the VM trusts. Verify that each emulator answers from the VM, and record the images and versions under design.md
- [x] 1.4 M1 (application stop and start) on the 24.04 VM, with per-run tokens `["deploy"]`, `["deploy","read"]` and `["root"]` issued with tinker. Verify by recording, under design.md M1, the routes, responses, abilities, the "stopped" field and its timing, and whether `start` returns a deployment that reaches `finished`. Keep the redacted responses as fixtures outside the repository
- [x] 1.5 M2 (database import) on the same VM, with dumps made per M3: `source: server` under `/var/lib/catalyst-backup/` (`0700 root`), with and without `replace_existing`, into a populated database, a corrupt dump, the status route and its terminal values, the abilities for import and status, the path access, and the 10 GiB message (read from the source if a 10 GiB dump is impractical, stated as such). Verify by recording each result under design.md M2, and save the status responses as harness fixtures
- [x] 1.6 M3 (`pg_dump` from the Coolify PostgreSQL container): local-socket authentication with no password, the exit code with a wrong database name, the size and time for the scaffold database, and `pg_restore --list` on the dump. Verify by recording under design.md M3
- [x] 1.7 M4 (volume archive and restore):
  - `docker run --rm -v <vol>:/v:ro <image> tar -C /v -czf - .` while the backend writes to the volume;
  - extraction with `find /v -mindepth 1 -delete` plus `tar -xzpf -`, preserving owner and modes and removing extra files;
  - choose and pin the helper image digest;
  - check whether Coolify's docker cleanup removes that image.

  Verify by recording under design.md M4
- [x] 1.8 M5 (rclone):
  - pick the version, and the `.deb` checksums for amd64 and arm64;
  - `rclone obscure -` from stdin;
  - per emulator, the hash `rclone check --one-way` uses or the size-only fallback (SFTP with and without `md5sum`/`sha1sum`), and `check`'s exit code on a size mismatch;
  - `no_check_bucket` with a MinIO credential without bucket creation;
  - a single-line `key_pem` for SFTP;
  - SFTP with `known_hosts_file`: success with the `ssh-keyscan` line, and failure before any upload after the container's host key is regenerated;
  - FTPS explicit TLS against the trusted test CA, and a refused untrusted certificate.

  Verify by recording under design.md M5
- [x] 1.9 M6 (rclone crypt): `crypt` over the base remote with `filename_encryption = off` and `directory_name_encryption = false`. Record the names at the destination, `rclone cryptcheck` on a good and on a tampered file, a copy back with decryption, and a wrong password failing visibly. Verify by recording under design.md M6
- [x] 1.10 M7 (systemd) on the 22.04, 24.04 and 26.04 VMs:
  - `systemd-analyze calendar` for `*-*-* 03:00:00`, `daily`, `every night` and an empty string;
  - a timer `catalyst-backup-alpha.prod.timer` running `catalyst-backup@alpha.prod.service`, with `%i` vs `%I` for identities with `.` and `-`;
  - a failed oneshot in `journalctl` and `systemctl list-timers`.

  Verify by recording under design.md M7
- [x] 1.11 M8 (Ubuntu 26.04 uutils) on the 26.04 VM: `mv -f` over an existing file, `mktemp`, `od -An -tu1 -N` on `/dev/urandom`, `umask 077` creation, and `flock -n -E 75`. Verify by recording under design.md M8, and adjust design decision 5 when a command fails
- [x] 1.12 M10 (GNU tar helper image and quiet deletion) on the 24.04 VM. Choose a Debian-slim (or equivalent) image with GNU tar and pin its index digest, referenced as `<name>:<tag>@<digest>`. Then measure:
  - tar's exit code with the M4 writer loop (expected 1), without it (0), and on a fatal error (2 or above);
  - symlink and file owners and modes after an extraction as root;
  - that the pinned reference survives Coolify's docker cleanup;
  - that `rclone delete` plus `rclone rmdirs` on an expired copy folder removes it and prints no `ERROR`, with the bucket-limited MinIO key and on the six emulator remotes. Otherwise, record the deletion that prints none.

  Verify by recording under design.md M10, and adjust design decisions 4, 5 and 8 when a result differs

## 2. Declarations (config and resolver)

- [x] 2.1 RED: in `test/deploy/config.test.ts`, add tests that `loadConfig` parses `deployment.backups.destination` (every field of the five types, including the SFTP `host_key`, `path`, `encryption`) and `environments.<env>.backups` (`schedule`, `retention_days`), and that a file without them still loads. Verify with the scoped mocha run that they fail
- [x] 2.2 GREEN: extend the raw and typed interfaces in `src/deploy/domain/config.ts`. Verify that the 2.1 tests pass and the existing config tests stay green
- [x] 2.3 RED: in `test/deploy/deployment-resolver.test.ts`, cover:
  - an unknown `type`, rejected before any credential read, naming the key and the five values;
  - the missing fields of each type, `path`, a non-boolean `encryption`, a `port` outside 1-65535;
  - for `sftp`, a missing `host_key` (reported before any credential read, naming the key), a multi-line or malformed one, an unknown key type, and a host pattern that matches neither `host` (port 22) nor `[host]:port`;
  - `schedule` empty, multi-line or with a control character; `retention_days` 0, negative or not an integer;
  - `backups` without `deployment.backups.destination` (an error), and `backups` without `back.database` (accepted, contents `files`);
  - a `backups` declaration under `provider: plesk`;
  - all of them reported in one error;
  - no block = no `backups` on the target;
  - `CoolifyEnvironmentTarget.backups` (with `contents` `db+files` or `files`) and the resolved `backupDestination` for a valid declaration.

  Verify that the tests fail
- [x] 2.4 GREEN: implement the validation in `src/deploy/domain/deployment-resolver.ts`. Verify that the 2.3 tests pass and the delivery-1 and delivery-2 resolver tests stay green
- [x] 2.5 Update `aurora.example.yaml` with a commented `deployment.backups` block (the five types, `encryption`) and an `environments.<env>.backups` example. Verify that `test/deploy/aurora-example.test.ts` loads it through `loadConfig` + `resolveDeployment` without errors

## 3. Local inputs (secrets read before any remote action)

- [x] 3.1 RED: create `test/deploy/backup-secrets.test.ts` for `readBackupSecrets` with an injected env and file reader:
  - per type, exactly the declared variables are read, and the variables of other types are never read;
  - each missing variable fails, naming it and the type;
  - both SFTP variables set fails, naming both;
  - an unreadable key or credentials file fails;
  - a GCS file that is not JSON fails;
  - `encryption: true` without `CATALYST_BACKUP_ENCRYPTION_PASSWORD` fails;
  - nothing is read when no selected environment declares `backups`.

  Verify that the tests fail
- [x] 3.2 GREEN: implement `readBackupSecrets` in `src/deploy/factories/adapter.factory.ts`, with its pure part in a domain module. Verify that the 3.1 tests pass
- [x] 3.3 RED: in `test/deploy/child-env.test.ts`, assert that `CATALYST_BACKUP_S3_ACCESS_KEY`, `CATALYST_BACKUP_S3_SECRET_KEY`, `CATALYST_BACKUP_AZURE_KEY`, `CATALYST_BACKUP_SFTP_PASSWORD`, `CATALYST_BACKUP_FTPS_PASSWORD` and `CATALYST_BACKUP_ENCRYPTION_PASSWORD` are absent from `childEnvironment()`. Verify that the tests fail
- [x] 3.4 GREEN: add them to `CLI_SECRET_ENV_VARS` in `src/deploy/domain/child-env.ts`. Verify that the 3.3 tests pass

## 4. Pure builders

- [x] 4.1 RED: create `test/deploy/backup-rclone-config.test.ts` for the renderer:
  - each type's base-remote fields per design decision 6, with SFTP pointing `known_hosts_file` to `/etc/catalyst/backup/<project>.known_hosts` and setting `host_key_algorithms` to the key type of the declared `host_key` (its second field, for example `ssh-ed25519` or `ecdsa-sha2-nistp256`);
  - `alias` without encryption and `crypt` with it, both named `catalyst-<project>`, with `remote = catalyst-<project>-base:<bucket or container>/<path>`;
  - `filename_encryption = off` and `directory_name_encryption = false`;
  - every value on one line (a multiline PEM as `\n`, minified GCS JSON);
  - `pass`/`password` left in clear for the script;
  - no field of another type;
  - a value with a newline, carriage return or NUL, which would break its `key = value` line, is rejected (naming the key only); a `]` is allowed.

  Verify that the tests fail
- [x] 4.2 GREEN: implement `src/deploy/domain/backup-rclone-config.ts`. Verify that the 4.1 tests pass
- [x] 4.3 RED: create `test/deploy/backup-entry-point.test.ts`:
  - the environment-settings renderer, with the fixed keys of design decision 5 (`CONTENTS`; the `POSTGRES_*` keys only with `db+files`) and validated uuids and identifiers;
  - the argv builders for each subcommand: the script path constant, the subcommand allowlist, the validated identity (`deploy-identity.ts`) or project, and the copy id. No payload in argv;
  - the copy-id validator (Q1 alphabet, length 10);
  - the parsers of `list` (with the contents column), `last`, the `COPY=` marker and `UNCHANGED`/`WRITTEN`;
  - the exit-code-to-error mapping (3, 4, 75, other), whose messages hold no stdin content.

  Verify that the tests fail
- [x] 4.4 GREEN: implement `src/deploy/domain/backup-entry-point.ts` and `backup-settings.ts`. Verify that the 4.3 tests pass
- [x] 4.5 RED: in `test/deploy/coolify-token.test.ts`, add `buildSessionTokenCommand(name, abilities)`, rejecting any ability outside `deploy`, `write`, `read` and `root`. The restore uses `["deploy","write","read"]` (measured least privilege, M1/M2), and the delivery-2 call keeps `["root"]`. Verify that the new tests fail
- [x] 4.6 GREEN: change `src/deploy/domain/coolify-token.ts`. Verify that the 4.5 tests pass and every delivery-2 token test stays green

## 5. The `backup` role and the script

- [x] 5.1 Write `ansible/coolify-server/roles/backup/tests/catalyst-backup.test.sh` for `run`, `list`, `last`, `configure-destination` and `configure-environment`, with these fakes on the PATH:
  - `rclone` with a temp-directory destination, argv and stdin logs, failure switches and a deterministic `obscure -`;
  - `docker` with `exec … pg_dump` and `run … tar` and their failure modes, including tar exit codes 1 and 2;
  - `rclone backend features` answering with or without `Hashes`;
  - `flock` with a busy mode, and `date` with a fixed "now".

  Cover:
  - the layout `<project>/<env>/<T>-<id>/` with `database.dmp`, one archive per volume, and the manifest (with its `contents` line) uploaded last;
  - `CONTENTS=files`: no `docker exec`, no `database.dmp`, manifest `contents files`;
  - a host-key failure from the fake `rclone` (SFTP): exit 1, nothing uploaded, temp removed, `last-success` unchanged, failure on stderr;
  - the id: 10 symbols of the 31-symbol alphabet, bytes ≥ 248 discarded (fake `od` output);
  - the temp directory removed on success and on each failing step (dump, archive, copy, check), with exit 1, no manifest and a failure line on stderr;
  - retention at 3, 8 and 30 days plus a foreign folder;
  - the verification method from `backend features`: `check --one-way` with a hash, `check --one-way --download` without one; with a `crypt` used remote in the project's rclone configuration, `cryptcheck` with a base hash and `check --one-way --download` on the crypt remote without one; no `--size-only` in any argv;
  - GNU tar exit 1 → the run succeeds with a warning line; exit 2 → exit 1, temp removed, no manifest;
  - retention runs `delete <folder>/` plus `rmdirs <folder>/` only on folders its own `lsf` listed in the run, never `purge`;
  - the failure cleanup: a failure at the dump or an archive makes no `delete`/`rmdirs` call; a failure after the upload started removes exactly the new folder;
  - a successful run (also on a hash-less destination) prints no line containing `ERROR`;
  - busy → 75, a bad subcommand, identity or id → 2, missing settings → 3;
  - `list` newest first with incomplete copies hidden and the contents column;
  - `last` → `never` and then the line;
  - `configure-*` → `WRITTEN` and then `UNCHANGED`, the `pass`/`password` values through `obscure -` stdin, the file mode `0600`;
  - no secret in any fake's argv.

  Verify that it fails against an empty `files/catalyst-backup`
- [x] 5.2 GREEN: write `roles/backup/files/catalyst-backup` (POSIX `sh`, design decisions 5 and 7, the M8 adjustments). Verify that the 5.1 harness passes and that `sh -n` and `shellcheck` are clean
- [x] 5.3 RED: add the `restore` cases to the harness, with a fake `curl` answering the M1/M2 shapes:
  - an unknown or incomplete id → exit 4 with zero `curl` and `docker` calls;
  - the call order: download, verify, stop, status polling, import with `"source":"server"` and `"replace_existing":true`, import polling, volume extraction, start, deployment polling;
  - an import failure → no volume touched, start still called, temp removed, exit 1 naming the import;
  - a `files` copy → no import call, only the volumes restored;
  - the download verified with the same method rule as `run` (`check`/`cryptcheck` with a hash, `check --download` without);
  - an archive whose extraction exits 2 (a hostile member) → exit 1 naming the volume step, start still called, temp removed;
  - a start failure → exit 1 naming the start;
  - the token read from stdin and present only in `curl`'s stdin, never in any argv.

  Verify that the new cases fail
- [x] 5.4 GREEN: implement `restore` in the script (design decision 8). Verify that the whole harness passes and that `sh -n` and `shellcheck` are clean
- [x] 5.5 RED: in `test/deploy/playbook-vars.test.ts`, add `backup_schedules` (identity and schedule) and `backup_unscheduled` (identities) from the selected environments, sorted, and `backup_known_hosts` (project and line) only for an `sftp` destination. No secret field may appear, two schedules for one identity are an error, and the mocha test runs the backup harness the way it runs the deploy harness. Verify that the tests fail
- [x] 5.6 GREEN: extend `src/deploy/domain/playbook-vars.ts`. Write `roles/backup/tasks/main.yml`, tagged `backup` and run after `deploy` in `site.yml` (design decision 4):
  - rclone from the pinned `.deb` with the per-architecture checksum;
  - the script `0755 root`;
  - the directories `0700`;
  - the service template;
  - `systemd-analyze calendar` for every schedule before any timer, with `check_mode: false` and the error of design decision 4;
  - the timers;
  - the SFTP `known_hosts` file (`0600 root`, exactly the declared line; the matching `host_key_algorithms` comes from the renderer of task 4.2);
  - the removal of the unscheduled identities.

  Add the rclone version (v1.75.2, M5), its checksums and the GNU tar helper image `debian:trixie-20261005-slim@sha256:a29215f6a35e51e22adffa17f89e9d2ef06214e64a2bad10d765c46aea49f11f` (M10) to `vars/pins.yml`, and update the comment of `site.yml`. Verify that the 5.5 tests pass and that `ansible-playbook --syntax-check site.yml` passes in the pinned venv

## 6. Port, shared session and adapter

- [x] 6.1 Create `src/deploy/ports/backup.port.ts` (`ensureBackups`, `listCopies`, `runBackup`, `restoreCopy`, `lastSuccess`, `BackupCopy`) with the JSDoc secret contract. Verify that it compiles in the test run
- [x] 6.2 RED: create `test/deploy/coolify-session.test.ts` for `openSession(remote, privilege, abilities)`/`closeSession`, extracted from `CoolifyApplicationAdapter`:
  - the `TOKEN=` marker judges success;
  - revocation reports exactly one row;
  - the sudo stdin head is respected.

  Verify that the tests fail
- [x] 6.3 GREEN: implement `src/deploy/adapters/coolify-session.ts` and make `CoolifyApplicationAdapter` use it. Verify that the 6.2 tests pass and that `coolify-application.adapter.test.ts` stays green unchanged
- [x] 6.4 RED: in `test/deploy/coolify-application.adapter.test.ts`, assert that `ApplicationResult.resources` holds the backend uuid and, with `back.database`, the PostgreSQL uuid (absent without it). Verify that the test fails
- [x] 6.5 GREEN: extend `src/deploy/ports/application.port.ts` and the adapter. Verify that the 6.4 test passes and the delivery-2 adapter tests stay green
- [x] 6.6 RED: create `test/deploy/coolify-backup.adapter.test.ts` with a fake `RemoteShellPort`:
  - `ensureBackups` sends the destination configuration once per project and server, and the settings per environment, each only on stdin after the sudo head; it reports items only on `WRITTEN`, and throws when built without destination secrets;
  - `listCopies`, `runBackup` and `lastSuccess` parse the script's output;
  - exit codes 3, 4 and 75 become their errors;
  - `restoreCopy` opens a session with `["deploy","write","read"]` (never `root`), sends the token only on stdin, and revokes it on success and when the call fails; a revoke failure fails the command;
  - no secret appears in any argv, result, log line or error.

  Verify that the tests fail
- [x] 6.7 GREEN: implement `src/deploy/adapters/coolify-backup.adapter.ts`. Verify that the 6.6 tests pass

## 7. Provision service and commands

- [x] 7.1 RED: in `test/deploy/provision.service.test.ts`, cover:
  - `ensureBackups` called after `ensureApplications` only for environments that declare `backups`, with the returned `resources`;
  - its items in the environment summary under `backup`;
  - `ensurePlatform` receiving `backup_schedules`/`backup_unscheduled` from the declarations;
  - the audit passing the same declarations to `auditPlatform`, printing `lastSuccess` per environment with backups, "no successful copy yet" otherwise, and keeping `clean` unchanged;
  - a missing destination secret failing before any remote call.

  Verify that the tests fail
- [x] 7.2 GREEN: change `src/deploy/services/provision.service.ts`, `createCoolifyAdapters` and `createCoolifyRun` in `src/deploy/factories/adapter.factory.ts`. `ProvisionRun` gains a required `backups: BackupPort`, and the composition root calls `readBackupSecrets` before any remote action. Verify that the 7.1 tests pass and the delivery-1 and delivery-2 service tests stay green
- [x] 7.3 RED: create `test/commands/backup/{list,run,restore}.test.ts`, and add cases to `test/commands/provision/{index,audit}.test.ts`:
  - `--env` is required; an environment without `backups` fails naming `environments.<env>.backups`; a provider other than `coolify` fails;
  - `restore` without `--copy`, or with a malformed id, fails before any adapter call;
  - `list` prints the table (ID, date UTC, size, contents) newest first, `run` prints the id, `restore` prints the result;
  - none of the three reads a `CATALYST_BACKUP_*` variable;
  - `provision` with a missing destination variable exits non-zero naming it before any remote action.

  Verify that the new cases fail and the existing ones keep their assertions
- [x] 7.4 GREEN: write `src/commands/backup/{list,run,restore}.ts` and wire `provision`/`provision audit`, with descriptions and examples. Verify that the 7.3 tests pass and that `pnpm cli:test` (lint included) is green
- [x] 7.5 Extend `test/deploy/product-context.test.ts` to search `ansible/coolify-server/roles/backup/**` and the backup domain modules for every bounded-context name in `backend/src/@app/*` and for `aurora-catalyst`. Verify that there is no match (AC3)

## 8. Documentation and skill pointer

- [x] 8.1 Write the "Backups" section of the guide in `packages/cli/README.md`, following the spec's documentation requirement:
  - the five types, with the inline `aurora.yaml` blocks and the SFTP-over-FTPS recommendation and its reason;
  - the SFTP `host_key`: `ssh-keyscan -p <port> <host>`, comparing its fingerprint (`ssh-keygen -lf`) with the one the destination's provider publishes, and what to do when the key changes;
  - what a copy holds (`db+files` or `files`, by `back.database`);
  - every `CATALYST_BACKUP_*` variable, and the dedicated credential with write, read, list and delete rights;
  - `schedule` (server time) and `retention_days`;
  - the commands, including the first `catalyst backup run` after `provision`;
  - restore semantics (replaces, no prompt, safe to re-run, the 10 GiB import limit);
  - the prominent lost-password note, the non-atomic note, root's access to the credentials, the disk-space note;
  - the journal (`journalctl -u 'catalyst-backup@*'`) and `provision audit`;
  - how each copy is verified: hashes on S3, Azure, GCS and SFTP with a shell; on FTPS and on SFTP without a shell, a download of the copy once per run with a byte comparison (nothing written to disk; a transfer equal to the copy's size per run);
  - a live volume archived while the backend writes: a file changed during the read is logged as a warning, not a failure;
  - a failed restore import reports its status, and the `pg_restore` messages are in the Coolify dashboard.

  Verify that every command in it is run in task 9.5 Evidence (2026-10-18): every command of the guide ran in 9.5 (design.md "Final run [task 9.5]"); 9.5 corrected `ssh-keyscan -q` and added the registry-credential note.
- [x] 8.2 Update `packages/cli/ansible/README.md`: the `backup` role in the role list and the commands paragraph; a "Backup contract" section (the layout, the id, the server paths, the units, the entry point and its exit codes, what a replacement must keep); the rclone and helper-image pins in the bump table, with the bump steps; the harness command. Verify that the paths it cites exist
- [x] 8.3 Update `packages/cli/CLAUDE.md`, in present state only:
  - the "Provision Module" section: the domain, ports and adapters lists, the backup step, the credentials line with the `CATALYST_BACKUP_*` variables;
  - a short "Backup Module" section (`catalyst backup list|run|restore`, `BackupPort`, the entry point, the secret contract).

  Verify that the paths it cites exist
- [x] 8.4 Add a `catalyst backup` line to `.claude/skills/catalyst-cli/SKILL.md`, pointing to the guide's "Backups" section and to the "Backup contract" of `ansible/README.md`. Regenerate the monorepo mirror with `node scripts/packager/publish.mjs` and run `catalyst-update-skill-registry`. Verify that the mirror drift check and the registry are clean
- [x] 8.5 Regenerate the oclif docs (`oclif readme --multi`). Verify that `docs/backup.md` lists `list`, `run` and `restore` with their flags

## 9. Real-server verification

- [x] 9.1 On the 1.3 Multipass VMs, run `catalyst provision` (packed CLI) with backups declared on `prod`, once per type: `s3` against MinIO, `sftp` against the SFTP container, `ftps` against the FTPS container, each with and without `encryption: true`. For `azure` and `gcs`, take the CLI-rendered configuration, add the emulator endpoint line by hand, and for `gcs` point the test service-account JSON's `token_uri` at a local token stub (design decision 11), and run the shipped script against Azurite and fake-gcs-server. Verify, per type:
  - the timer is active with the declared next run;
  - the configuration is `0600 root`;
  - `catalyst backup run` creates a complete copy with the A4 layout;
  - `/var/lib/catalyst-backup/<identity>/work` no longer exists;
  - `catalyst backup list` shows the copy;
  - with encryption, the files at the destination are not a readable dump or gzip, and a restore succeeds;
  - the verification method matches the backend (hashes on MinIO, Azurite, fake-gcs and SFTP with a shell; `check --download` on FTPS and SFTP without a shell), and the journal of a successful run holds no `ERROR` line.
- [x] 9.2 On one VM, verify:
  - a second `provision` reports 0 backup items;
  - a schedule set 2 minutes ahead produces a copy, and the journal records its success with no `ERROR` line;
  - a copy taken while a writer creates and deletes files in the uploads volume succeeds with a warning line;
  - a dump failure (wrong `POSTGRES_DB` in the settings) exits non-zero with no `ERROR` from rclone and no call to the destination (SFTP);
  - a failing destination (the emulator stopped) makes the run exit non-zero, logs the failure to the journal, leaves no temp directory and no listed copy;
  - an invalid `schedule` stops `provision` with the M7 message and writes no timer;
  - SFTP with the container's host key regenerated: the run fails before uploading, the journal records the host-key error, no temp directory remains, and `provision audit` still shows the previous last success; restoring the declared key makes the next run succeed;
  - a hand-edited `OnCalendar` is drift in `provision audit`, and `provision` restores it;
  - removing the `backups` block removes the timer and leaves the copies;
  - `provision audit` prints the last successful copy, and "no successful copy yet" before the first.
- [x] 9.3 Restore on a VM: take a copy, then change a row, add an uploaded file and delete another, then run `catalyst backup restore --env prod --copy <id>`. Verify that the row and both files are as in the copy, that the backend is `running:healthy` and `/api/health` answers 200, and that no restore directory remains. Repeat with an environment without `back.database` (a `files` copy): `list` shows `files`, and the restore touches only the volumes. Then verify that an unknown id exits non-zero with the backend still running and nothing changed, and that a corrupt dump (replaced in a copy at the emulator) fails at the import, leaving the database unchanged, the volumes untouched and the backend running
- [x] 9.4 Two projects on one VM, `alpha` and `beta`, both with `prod` backups. Verify that `beta`'s provision leaves `alpha`'s timer, configuration and state unchanged (timestamps), and that both jobs run at the same minute and both produce complete copies. During every run of 9.1–9.4, sample `ps -eo args` on the laptop and the VM, and search `aurora-deploy.log`, the console output and `journalctl` for every destination secret, the encryption password and the restore token. Verify that there are 0 occurrences (AC3, secrets)
- [x] 9.5 On the owner's public server (`194.164.160.215`, Ubuntu 26.04), with the real destination of task 1.2 (SFTP at the owner's storage provider, with its `host_key` verified once), follow only the 8.1 guide on the existing deployed project. Verify:
  - a scheduled copy happens at a near schedule;
  - nothing is left on the server after it;
  - `catalyst backup list` shows it;
  - a data change (a row and an uploaded file) followed by `catalyst backup restore` of the copy brings back the row and removes the file, with the backend healthy at its public URL (AC1, AC2);
  - no step outside the guide was needed.

  Record the evidence and the durations under design.md M9 Evidence (2026-10-18): design.md "Final run [task 9.5]": scheduled copy gjavrkzncs to HiDrive in 11 s, nothing left on the server, `list` in 3 s, restore in 29 s removed the added row and file, `/api/health` 200. One restore failed at the start on an invalid GHCR credential, outside the backup path; the guide now names it.

## 10. Closing gates

- [x] 10.1 SPEC CONFORMITY (fresh context, read-only verifier, not the implementer): walk every requirement and scenario in `specs/cli-backups/spec.md` and `specs/cli-server-provisioning/spec.md`, and classify each one as implemented, partial or missing, with file:line and the covering test or the task 9 evidence. Verify that no item is partial or missing (any such item goes back to its implementation task first) Evidence (2026-10-18): the spec/design disagreements (journal only for scheduled runs, a retention failure keeps the complete copy) and the missing oclif topic were fixed in 0a71c19bc; no item left partial or missing.
- [x] 10.2 `/security-review` over the change's diff in fresh context. It covers:
  - the destination secrets on stdin and in the root-only configuration;
  - `rclone obscure -` and the input hash;
  - the encryption password;
  - the per-run restore token and its abilities (`deploy`, `write`, `read`);
  - the script's entry point (allowlists, `case` validation, no sourcing of the settings file, no secret in argv or the journal);
  - the temp and restore directories (`0700`, trap);
  - the destructive restore (unknown id changes nothing; the trap restarts the backend);
  - the volume extraction (path traversal inside the archive);
  - the SFTP `host_key` verification (`known_hosts_file`, `host_key_algorithms` from the declared line, the validation of the declared line);
  - the child-env scrub list.

  Verify that every confirmed finding is fixed and that `pnpm cli:test` is green afterwards Evidence (2026-10-18): no confirmed finding; one INFO (without encryption, a restore trusts the destination) became a guide sentence in e4279ee96.
- [x] 10.3 `judgment-day` (two blind judges, orchestrator-verified findings, one scoped re-judge) plus `/code-review high`, since the diff touches `packages/`. Verify that every verified finding is fixed and that the re-judge is clean Evidence (2026-10-18): judgment-day rounds 1-3 found real items, fixed in d3a33ee2c, 71d221d36 and 010629fbc; the round-4 re-judge closed the ledger (one theoretical item, Go rclone and SIGPIPE, kept as INFO). /code-review high returned 10 items, verified against the code; none has an incident behind it, so all are INFO with no code change: the restore token revoked while a dropped session still cleans up, no SIGINT revoke, an empty `destination:` key crashing instead of a message, the retention message after a transport failure, the cleanup during an import timeout, the unnamed `rclone obscure` failure, the non-null uuid assertions, timers armed before the application layer, one `rclone cat` per copy in `list`, and `identityOf` beside `deployIdentity`.
- [x] 10.4 Tick the T-160.3 acceptance criteria with their evidence in the task log: 1 and 2 from tasks 9.3 and 9.5, 3 from tasks 7.5 and 9.4. Open the PR to the parent branch `task/T-160`. Verify that `pnpm cli:test` is green on the final commit Evidence (2026-10-18): the three criteria ticked in the task log with their evidence; PR from `task/T-160.3` to `task/T-160`; `pnpm cli:test` 4521 passing, 0 failing, 0 lint errors on bbb3ce0f1 (this tick changes only this file).
