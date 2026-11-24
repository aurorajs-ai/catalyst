## Why

Deliveries 1 and 2 leave an application running on a Coolify server, but its data has no copy anywhere else. Losing the server, a bad migration or a wrong delete loses the database and the uploaded files for good. This change delivers scheduled, off-server backups of both and a tested restore. It is delivery 3 of 3 for task T-160 (subtask T-160.3), measured against its three acceptance criteria:

1. The database has a scheduled backup and a tested restore.
2. The application's uploaded files have a scheduled backup and a tested restore.
3. The backup artifacts name no product context.

## What Changes

- **New declarations in `aurora.yaml`.** `deployment.backups.destination` declares one destination per project. Its `type` is one of `s3`, `azure` (Azure Blob), `gcs` (native Google Cloud Storage with a service-account JSON), `sftp` or `ftps`. Each type has its own non-secret fields, plus `path` and an optional `encryption: true`. For `sftp` the fields include a required `host_key` (the `ssh-keyscan` line the developer verifies once), so the destination's host key is checked on every connection. `environments.<env>.backups` declares `schedule` (systemd `OnCalendar` syntax) and `retention_days`. Without that block, the environment has no backups. With it, the copy holds what the CLI creates for that environment: the database when `back.database` is declared, and the uploads volumes always.
- **`catalyst provision` also sets up the backups** of each selected environment that declares them. The server layer gains a `backup` role. It installs rclone at a pinned version, the backup script, one systemd timer per deploy identity `<project>.<env>`, and, for an `sftp` destination, the declared host key in a root-only `known_hosts` file. It validates each `schedule` with `systemd-analyze calendar`, and an invalid one stops the run. After the application layer, the CLI writes, through the script's server-side entry point:
  - the project's rclone configuration, holding the destination secrets, readable by root only;
  - the environment's backup settings (resource identifiers, retention, encryption flag).
- **One sequential job per `<project>.<env>`** runs at the declared schedule. Its steps: dump the database (`pg_dump`, custom format) when one is declared, archive each uploads volume, upload, verify, delete the local copy, then apply retention at the destination. Nothing is kept on the server, also when a step fails. Coolify's own scheduled backups are not used. Coolify is used only for its database import API during a restore.
- **Each copy has an identity**: a 10-character id generated on the server from `/dev/urandom`, without ambiguous characters. The copy lives at `<path>/<project>/<env>/<YYYYMMDDTHHMMSSZ>-<id>/`, with the database dump (when declared), one archive per volume and a manifest written last that records the contents (`db+files` or `files`). With `encryption: true` the content is encrypted with rclone `crypt` before it leaves the server.
- **New command topic `catalyst backup`**:
  - `list --env <env>`: the complete copies, newest first, with id, date (UTC), size and contents;
  - `run --env <env>`: the same job, now;
  - `restore --env <env> --copy <id>`: restores what the copy contains and nothing else. It downloads the copy to the server, stops the backend, replaces the database through Coolify's import in one transaction when the copy holds a dump, makes each volume exactly as in the copy, starts the backend, and always removes the temporary files. There is no confirmation prompt. An unknown id stops the command with nothing changed.
- **`catalyst provision audit` reports the last successful copy** of each environment that declares backups. The timer writes failures to the server's journal.
- **Destination secrets** come from environment variables on the developer's laptop. The CLI reads only the ones the declared type needs, sends them once on stdin, and joins them to the child-process scrub list.
- **Documentation**: a "Backups" section in the guide of `packages/cli/README.md`, plus `ansible/README.md`, `packages/cli/CLAUDE.md`, `aurora.example.yaml` and the `catalyst-cli` skill pointer. The guide recommends SFTP over FTPS and says why. It states in a prominent note that losing the encryption password loses every copy, and that the database and the files are copied seconds apart, not as one atomic snapshot.

### Non-goals

- Redis data. Redis holds cache and queue state, and no acceptance criterion asks for it.
- Coolify's dashboard notifications for backup failures. This path does not go through Coolify, so the journal and the audit are the monitoring (owner, accepted).
- A per-server backup application (Node, Go or a container image). The host has no Node, and the server-side logic is short. The data contract and the single server-side entry point let a later change replace the script on a measured reason.
- Restoring into another environment or another server. A restore targets the environment the copy belongs to.
- Deleting copies at the destination when a declaration is removed. Copies are data.
- Incremental copies. Every copy is full (owner, 2026-10-18). The path to incremental storage and upload is restic with deduplication, in its own change when the data volume asks for it; it would make encryption mandatory and replace the plain files at the destination with a restic repository. True PostgreSQL incremental backup (WAL archiving, point-in-time recovery) is out of scope.

## Capabilities

### New Capabilities
- `cli-backups`: the backup declarations and their validation, the scheduled job and its flow, the copy identity and destination layout, per-identity isolation, the destination secrets, `catalyst backup list|run|restore`, encryption, the last-success report in `provision audit`, and the product-agnostic backup artifacts.

### Modified Capabilities
- `cli-server-provisioning`:
  - the server layer also holds the `backup` role (pinned rclone, the backup script, a timer per declared identity), and an invalid schedule stops provisioning;
  - the secret requirement names the files that other capabilities allow on the server, among them the backup destination configuration.

## Architectural artifacts

Each item below changes the shape of `packages/cli`. None exists yet. Where an existing artifact is extended instead, the item says so.

### A1. The `backup` role in the Ansible bundle: pinned rclone, the backup script and its systemd units
1. **Reason**: the owner chose a server-side job (decision 1). Nothing on the server can copy data off it today:
   - the bundle's roles (`preflight`, `packages`, `ssh`, `fail2ban`, `firewall`, `coolify`, `deploy`) hold a hardened host, Coolify and the deploy account (`site.yml`);
   - Coolify 4.4.6 ships its scheduled backups only to S3 (`S3Storage` plus `mc cp`, briefing). The owner needs Azure Blob, GCS, SFTP and FTPS too;
   - a separate uploader beside Coolify's scheduler would race Coolify's in-place `pg_dump > file`, and could upload a half-written dump and then delete it.
   AC1 and AC2 need a scheduled copy of the database and of the uploads volumes. The server needs a scheduler, an uploader that speaks five protocols, and the job itself.
2. **Conflicts checked**:
   - **The `deploy` role**: it owns an SSH account and a forced command for CI, a credential path *into* the server. Backups are a data path *out* of it, run by root, with other secrets and another lifecycle. Mixing them would make one role hold two unrelated concerns.
   - **The `coolify` role**: it installs and configures Coolify. Backups deliberately do not go through Coolify's scheduler (decision 1).
   - **The `packages` role**: it applies apt updates. rclone at a pinned version comes from the upstream release with a pinned checksum, not from the Ubuntu archive, whose version differs per release. This is the same pattern as `ufw-docker` in the `firewall` role.
   - **Coolify's scheduled backups** (`scheduled_database_backups`, `scheduled_volume_backups`): S3 only. No default schedule exists for a new database (only `coolify-db`, id 0), so nothing collides with them.
   - **A cron entry**: rejected. A systemd timer logs each run in the journal with its exit status (decision 11), and `systemd-analyze calendar` validates its expression (decision 4).
   - The decision: a new role `backup` in the existing `coolify-server` bundle, tagged and run after `deploy`. The *placement* follows the bundle's pattern of one tagged role per concern, so `provision audit` checks it in check mode for free. The *mechanism* is new: a scheduled job, a new pinned binary, and a new data path off the server. That is why it goes through this gate.
3. **Impact**:
   - `vars/pins.yml` gains the rclone version, one checksum per architecture (amd64 and arm64), and the pinned helper image the job uses to read a volume.
   - The playbook takes the declared schedules of the selected environments as variables. It never touches the timer of an identity it was not given, so two projects on one server keep their own timers.
   - `provision audit` reports a changed script, binary, unit or schedule as drift.
   - Every identity with backups adds one timer and one state directory.
   - Removing the mechanism means deleting the role and the units. The copies at the destination stay.
4. **Documentation**: `packages/cli/ansible/README.md` covers the role, what the script does, its entry point and exit codes, the pins and how to bump rclone, and the journal. The guide in `packages/cli/README.md`, and a pointer from `.claude/skills/catalyst-cli/SKILL.md`.
5. **Consent: GIVEN (owner, 2026-10-17).**

### A2. New `aurora.yaml` keys: `deployment.backups.destination` and `environments.<env>.backups`
1. **Reason**: under golden rule 1 the backups exist only when declared. No key declares a destination, a schedule or a retention today (`domain/config.ts:32-50`).
2. **Conflicts checked**:
   - **`deployment.coolify`**: reserved for Coolify settings. The destination is not a Coolify setting, because Coolify's backup storage is not used.
   - **`server`**: it declares where the CLI connects. A destination is where the data goes, a project property, so it lives under `deployment` beside `dns`.
   - **Per-environment destination**: rejected by the owner (one destination per project, decision 4). The layout separates environments by folder.
   - **`environments.<env>.back.database`**: reused. It is what makes a database exist. The copy holds the database only when it is declared, and the uploads volumes always (golden rule 1: the CLI imposes nothing the YAML does not declare).
   - **Secrets in `aurora.yaml`**: rejected. The file is committed. The secrets come from environment variables (A3, decision 5).
   - The decision: `deployment.backups.destination` with `type` (`s3` | `azure` | `gcs` | `sftp` | `ftps`), `path`, the type's own non-secret fields (`s3`: `endpoint`, `bucket`, `region`; `azure`: `account`, `container`; `gcs`: `bucket`; `sftp`: `host`, `port`, `user`, `host_key`; `ftps`: `host`, `port`, `user`) and optional `encryption`; and `environments.<env>.backups` with `schedule` and `retention_days`.
3. **Impact**:
   - `config.ts` and `deployment-resolver.ts` change, and so do `aurora.example.yaml` and the guide.
   - No breaking change: every key is optional, and absent means "no backups".
   - Every error is reported in the resolver's single error, before any credential is read or remote action is taken.
   - `schedule` is checked on the laptop only for being one line with no control characters, because it lands in a unit file. Its syntax is validated on the server by `systemd-analyze calendar` (owner).
4. **Documentation**: `aurora.example.yaml` (a commented block), the guide's "Backups" section, and the "Provision Module" section of `packages/cli/CLAUDE.md`.
5. **Consent: GIVEN (owner, 2026-10-17).**

### A3. The `catalyst backup` command topic, `BackupPort` and its Coolify adapter
1. **Reason**: the owner asked for `catalyst backup list|run|restore` (decision 6). No command or port expresses a backup operation today: `provision` and `provision audit` bring a server or an environment to a declared state, and `deploy` pushes a branch.
2. **Conflicts checked**:
   - **`PlatformPort`** (`ensurePlatform`, `auditPlatform`, `readDeployKeys`): it brings a *server* to its declared state through the playbook, and the `backup` role reaches the server through it unchanged (A1). Listing, running and restoring copies are operations on an *environment's data*, not server state, and they have no ensure/audit pair. Adding them would break the port's symmetry, the same reason delivery 2 kept the application layer out of it.
   - **`ApplicationPort`** (`ensureApplications`): it aligns one environment's Coolify resources and is idempotent by contract. A restore is destructive and imperative, and a list reads a remote destination. As extra methods they would turn an intent-level port into a grab bag. The application layer already knows the resource identifiers the backups need, so `ApplicationResult` gains them (an extension, below).
   - **`RemoteShellPort`**: reused unchanged as the transport. Every backup operation is one call to the script's server-side entry point, with secrets and the per-run token on stdin.
   - **The per-run Coolify session** (`coolify-token.ts`, delivery 2): reused for the restore, which needs Coolify's API to stop and start the backend and to import the database. The issue/revoke sequence lives inside `CoolifyApplicationAdapter` today. It is extracted into a shared helper, and the token abilities become a parameter (an extension, below).
   - The decision: one new intent-level port, `BackupPort`, with `ensureBackups` (writes the destination configuration and the environment settings after the application layer), `listCopies`, `runBackup`, `restoreCopy` and `lastSuccess`. Its adapter is `CoolifyBackupAdapter`, plus three oclif commands under `src/commands/backup/`.
3. **Impact**:
   - `createCoolifyAdapters` and `createCoolifyRun` build the adapter.
   - `ProvisionService.provision` calls `ensureBackups` per environment that declares backups, after `ensureApplications`, and `audit` calls `lastSuccess`.
   - The destination secrets reach only the adapter's constructor, and only for `provision`. `list`, `run` and `restore` need none on the laptop, because the server holds the configuration.
   - A future platform is one more adapter.
4. **Documentation**: the port's JSDoc (intent, secret contract), the "Provision Module" section of `packages/cli/CLAUDE.md` (plus a short "Backup Module" section), the oclif docs (`oclif readme --multi`), and the guide.
5. **Consent: GIVEN (owner, 2026-10-18).**

### A4. The backup data contract and the server-side entry point
1. **Reason**: the owner asked that the destination layout, the copy id, the per-project configuration and the per-identity timers form a contract that a future per-server application can inherit, and that the script be replaceable behind one server-side entry point the CLI calls (decision 10). That is a convention future work must follow, so it passes this gate on its own, apart from the role that first implements it.
2. **Conflicts checked**:
   - **The delivery-2 deploy identity** (`domain/deploy-identity.ts`): reused as the key of every server-side backup path, timer and lock. Nothing new is invented for isolation.
   - **The delivery-2 files under `/var/lib/catalyst-deploy/`**: they belong to the deploy account and are readable by it. Backup state is root-only, so it gets its own root-owned paths and does not share that directory.
   - **The `catalyst-deploy` forced command**: it is an SSH-access contract for CI with a two-word allowlist. The backup entry point is called by root through the CLI's own channel, with a small subcommand allowlist. The two contracts stay separate.
   - The decision, written down in one place (`ansible/README.md`, "Backup contract"):
     - **Destination layout**: `<path>/<project>/<env>/<YYYYMMDDTHHMMSSZ>-<id>/` holding `database.dmp` (when the environment declares a database), `<volume name>.tar.gz` per volume and `manifest`, which is written last and records the contents (`db+files` or `files`);
     - **Copy id**: 10 characters from the 31-symbol alphabet `23456789abcdefghjkmnpqrstuvwxyz`, generated from `/dev/urandom` by rejection sampling (≈ 49.5 bits);
     - **Server paths**: `/etc/catalyst/backup/<project>.rclone.conf` (`0600 root`, remote `catalyst-<project>`), `/etc/catalyst/backup/<project>.known_hosts` (`sftp` only, `0600 root`), `/etc/catalyst/backup/<project>.<env>.conf`, and `/var/lib/catalyst-backup/<project>.<env>/` for work, restore and last-success state;
     - **Units**: `catalyst-backup@.service` and `catalyst-backup-<project>.<env>.timer`;
     - **Entry point**: `/usr/local/lib/catalyst/catalyst-backup <subcommand> <identity> [<copy id>]`, with a subcommand allowlist and documented exit codes.
3. **Impact**: a replacement (a Go binary, a container) must keep the layout, the id, the entry point and its exit codes. Copies made by today's script then stay listable and restorable. Changing the layout later means a migration of existing copies, or a reader for both layouts.
4. **Documentation**: `packages/cli/ansible/README.md` ("Backup contract"), the header of the script, and a pointer from the guide.
5. **Consent: GIVEN (owner, 2026-10-18).**

### Extensions that are not new artifacts
- **`domain/child-env.ts`**: `CLI_SECRET_ENV_VARS` gains `CATALYST_BACKUP_S3_ACCESS_KEY`, `CATALYST_BACKUP_S3_SECRET_KEY`, `CATALYST_BACKUP_AZURE_KEY`, `CATALYST_BACKUP_SFTP_PASSWORD`, `CATALYST_BACKUP_FTPS_PASSWORD` and `CATALYST_BACKUP_ENCRYPTION_PASSWORD` (delivery-2 rule R10). The two `*_FILE` variables hold paths, not secrets, so they are not scrubbed.
- **`deployment-resolver.ts`**: it gains the backup validation and returns each environment's backup declaration on `CoolifyEnvironmentTarget`.
- **`playbook-vars.ts`**: it gains `backup_schedules`, `backup_unscheduled` (identities and expressions) and, for `sftp`, `backup_known_hosts` (project and host-key line). None is a secret.
- **`ApplicationResult`**: it gains the backend's uuid and, when a database is declared, the PostgreSQL resource's uuid (non-secret), so `ensureBackups` needs no second lookup.
- **The per-run session**: it is extracted from `CoolifyApplicationAdapter` into a shared helper that the backup adapter reuses, with the abilities as a parameter (`coolify-token.ts`).
- **`ProvisionService.audit`**: it prints the last successful copy per environment. It reports, and it does not change the exit code.
- **`test/deploy/product-context.test.ts`**: it also scans the `backup` role and script (AC3).

## Business rules affected

None. The change touches only `packages/cli` (the CLI and its Ansible bundle) and its documentation. No bounded context of the catalog is involved (`blueprint/business-rules-index.json` has no rule for the CLI or for backups), and no new rule is created.

## Harness rules applicable

- `HR-ARTIFACTS-001` — COMPLY. The `catalyst-cli` skill pointer edit reaches the scaffold mirror only by running `node scripts/packager/publish.mjs`, never by hand-editing the mirror.

No other active rule has a `byPath` pattern that matches `packages/cli/**`.

## Impact

- **Code**:
  - in `packages/cli/src/deploy/`: `domain/config.ts`, `domain/deployment-resolver.ts`, `domain/child-env.ts`, `domain/playbook-vars.ts` and `domain/coolify-token.ts`; new domain modules for the backup declarations, the rclone configuration builder and the entry-point commands; the new `ports/backup.port.ts` and `adapters/coolify-backup.adapter.ts`; a shared Coolify session helper; `ports/application.port.ts`, `adapters/coolify-application.adapter.ts`, `services/provision.service.ts` and `factories/adapter.factory.ts`;
  - the new `src/commands/backup/{list,run,restore}.ts`, and `src/commands/provision/{index,audit}.ts`;
  - in `ansible/coolify-server/`: the new `roles/backup/` with `files/catalyst-backup` and `tests/catalyst-backup.test.sh`, plus `site.yml` and `vars/pins.yml`;
  - `aurora.example.yaml`.
- **Tests**: new mocha suites under `test/deploy/` and `test/commands/backup/`, and the sh harness run from mocha. The existing suites stay green.
- **Runtime dependencies**: on the server, rclone (pinned, installed by the role), `python3` (already present), `flock` (util-linux), Docker, and one pinned helper image. No new dependency on the laptop.
- **Security surface**: destination credentials (five types), an encryption password, a root-only configuration file holding them on the server, a destructive restore driven through the Coolify API with a per-run token, and a new outbound data path. `/security-review` is mandatory before the verification gate.
- **Docs**: `packages/cli/README.md` ("Backups"), `packages/cli/ansible/README.md`, `packages/cli/CLAUDE.md`, `aurora.example.yaml`, `.claude/skills/catalyst-cli/SKILL.md`, then the mirror regeneration and the skill registry.
