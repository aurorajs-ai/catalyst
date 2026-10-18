# cli-backups Specification

## Purpose
Lets a developer keep scheduled, off-server copies of an environment's database and uploaded files, list them, take one on demand and restore one, driven only by what the root `aurora.yaml` declares, on a server prepared by `cli-server-provisioning` and `cli-app-deployment`.

## Requirements

### Requirement: Backups are declared, never inferred
When `deployment.provider` is `coolify`, an environment SHALL have backups only when it declares `environments.<env>.backups`, and the project SHALL have a destination only when it declares `deployment.backups.destination`. Without `environments.<env>.backups`, the environment has no backups, and the CLI MUST NOT create a schedule, read a destination secret or contact a destination for it.

`deployment.backups.destination` declares:
- `type`: one of `s3`, `azure`, `gcs`, `sftp`, `ftps`;
- `path`: the base folder (`sftp`, `ftps`) or the prefix inside the bucket or container (`s3`, `azure`, `gcs`);
- the type's own fields, all required: `s3` → `endpoint`, `bucket`, `region`; `azure` → `account`, `container`; `gcs` → `bucket`; `sftp` → `host`, `port` (an integer from 1 to 65535), `user`, `host_key`; `ftps` → `host`, `port`, `user`;
- `host_key` (`sftp` only): the server's host key as one `known_hosts` line, as `ssh-keyscan` prints it (`<host> <key type> <base64 key>`, with `[<host>]:<port>` when the port is not 22), which the developer verifies once;
- `encryption` (optional): `true` or `false`; absent means `false`.

`environments.<env>.backups` declares:
- `schedule`: a systemd calendar expression on one line, with no control characters;
- `retention_days`: an integer of at least 1.

The copy of an environment holds what the CLI creates for it: the database when `back.database` is declared, and the backend's uploads volumes always. An environment that declares `backups` without `back.database` is valid, and its copies hold the uploads volumes only. An environment that declares `backups` while `deployment.backups.destination` is absent is an error. A `backups` declaration in a selected environment, or `deployment.backups`, under `deployment.provider` `plesk` is an error that names the key and states that backups need the `coolify` provider. Every missing or malformed declaration MUST be reported, all of them in one error, before any credential is read or remote action is taken. An unknown `type` MUST name the key and list the five accepted values.

#### Scenario: No backups block
- **WHEN** environment `dev` declares no `backups` and `catalyst provision --env dev` runs
- **THEN** no backup timer exists for `dev`, no `CATALYST_BACKUP_*` variable is read, and no destination is contacted

#### Scenario: Unknown destination type
- **WHEN** `deployment.backups.destination.type` is `dropbox`
- **THEN** the command exits non-zero before any credential is read or remote action is taken, and the error names `deployment.backups.destination.type` and the values `s3`, `azure`, `gcs`, `sftp`, `ftps`

#### Scenario: Missing fields of the declared type
- **WHEN** the type is `s3` and `bucket` is missing, and environment `prod` declares `retention_days: 0`
- **THEN** a single error lists `deployment.backups.destination.bucket` and `environments.prod.backups.retention_days`, before any remote action

#### Scenario: SFTP without a host key
- **WHEN** the type is `sftp` and `deployment.backups.destination.host_key` is missing
- **THEN** the command exits non-zero before any credential is read or remote action is taken, and the error names `deployment.backups.destination.host_key`

#### Scenario: Backups without a destination
- **WHEN** environment `prod` declares `backups` and `deployment.backups.destination` is absent
- **THEN** the command exits non-zero before any remote action, and the error names `deployment.backups.destination`

#### Scenario: Multi-line schedule
- **WHEN** `environments.prod.backups.schedule` holds a newline
- **THEN** the command exits non-zero before any remote action, and the error names the key

### Requirement: Destination secrets come from the environment, only for the declared type
The destination secrets SHALL be read only from these environment variables on the machine that runs `catalyst provision`, and only the variables that the declared type needs:
- `s3`: `CATALYST_BACKUP_S3_ACCESS_KEY` and `CATALYST_BACKUP_S3_SECRET_KEY`;
- `azure`: `CATALYST_BACKUP_AZURE_KEY`;
- `gcs`: `CATALYST_BACKUP_GCS_CREDENTIALS_FILE`, the path to a service-account JSON file, which the CLI reads;
- `sftp`: exactly one of `CATALYST_BACKUP_SFTP_PASSWORD` or `CATALYST_BACKUP_SFTP_KEY_FILE` (the path to a private key, which the CLI reads);
- `ftps`: `CATALYST_BACKUP_FTPS_PASSWORD`;
- with `encryption: true`, also `CATALYST_BACKUP_ENCRYPTION_PASSWORD`.

They MUST be read only when at least one selected environment declares `backups`, and before any remote action. A missing variable, an unreadable file, a credentials file that is not JSON, or both SFTP variables set MUST stop the command before any remote action, with an error that names the variable or variables and the declared type. `catalyst backup list`, `run` and `restore` MUST NOT read any destination secret.

#### Scenario: Missing variable for the declared type
- **WHEN** the type is `azure`, environment `prod` declares `backups`, and `CATALYST_BACKUP_AZURE_KEY` is not set
- **THEN** `catalyst provision --env prod` exits non-zero before any remote action, and the error names `CATALYST_BACKUP_AZURE_KEY` and the type `azure`

#### Scenario: Variables of another type are not read
- **WHEN** the type is `sftp` and `CATALYST_BACKUP_S3_SECRET_KEY` is set
- **THEN** that variable is neither read nor sent to the server

#### Scenario: Encryption password missing
- **WHEN** `encryption` is `true` and `CATALYST_BACKUP_ENCRYPTION_PASSWORD` is not set
- **THEN** the command exits non-zero before any remote action, and the error names `CATALYST_BACKUP_ENCRYPTION_PASSWORD`

### Requirement: Provision sets up the declared backups
For each selected environment that declares `backups`, `catalyst provision` SHALL leave the environment's server in this state:
- a timer for the deploy identity `<project>.<env>` that runs the backup job at the declared `schedule`;
- the project's destination configuration, holding the destination secrets, readable only by root;
- for `sftp`, the declared `host_key` in a `known_hosts` file readable only by root, which the destination configuration uses, so the destination's host key is verified on every connection;
- the environment's backup settings: the identifiers of the backend's uploads volumes and, when `back.database` is declared, of the PostgreSQL resource, and the declared `retention_days`. Whether copies are encrypted lives only in the destination configuration.

The schedule MUST be validated on the server with `systemd-analyze calendar` before any timer is written. An invalid expression MUST stop the run with an error that names the environment and the expression. For a selected environment that does not declare `backups`, the run MUST leave no timer for its identity. A second run with unchanged declarations and secrets MUST report no backup change. The run MUST NOT take a copy.

#### Scenario: First provision with backups
- **WHEN** environment `prod` declares `backups` with `schedule: "*-*-* 03:00:00"` and `catalyst provision --env prod` runs
- **THEN** the server holds an active timer for `<project>.prod` whose next run is at 03:00 server time, the destination configuration is owned by root with mode `0600`, and no copy exists yet

#### Scenario: Invalid schedule
- **WHEN** `environments.prod.backups.schedule` is `every night`
- **THEN** provisioning stops with a non-zero exit, the error names `prod` and `every night`, and no timer is written for `prod`

#### Scenario: Backups block removed
- **WHEN** environment `prod` had a backup timer, its `backups` block is removed, and `catalyst provision --env prod` runs
- **THEN** no timer exists for `<project>.prod`, and the copies at the destination are untouched

#### Scenario: Second run
- **WHEN** `catalyst provision --env prod` runs twice with nothing changed
- **THEN** the second run reports no backup item as changed

### Requirement: The backup job copies what the CLI created, then leaves nothing on the server
Each run of the job for an identity, scheduled or on demand, SHALL do these steps in order:
1. dump the environment's database in PostgreSQL's custom format when `back.database` is declared, and archive each uploads volume, read without writing to it, into a temporary directory on the server;
2. upload them to a new copy at the destination;
3. verify the upload against the local files: by hash where the destination supports one, otherwise by downloading the copy once and comparing its bytes, without writing it to disk;
4. write the copy's manifest, which records the copy's contents (`db+files` or `files`) and its files, and marks the copy complete;
5. delete the temporary directory;
6. delete, at the destination, the copies of this identity whose folder-name date is older than `retention_days`, choosing only among the folders listed at the destination in the same run.

A file that changes or disappears while a volume is archived does not fail the run: the run logs a warning, and the copy holds the files that existed for the whole read. A successful run MUST write no error line to the journal. The temporary directory MUST be removed whether the run succeeds or fails. A failed run MUST exit non-zero and MUST report its failure: a scheduled run writes it to the server's journal, and an on-demand run (`catalyst backup run`, `catalyst backup restore`) reports it through the CLI, which shows the failed step. A run that fails before its manifest is written MUST NOT leave a copy that `catalyst backup list` shows. A retention failure fails the run, naming the retention, and keeps the complete new copy: `list` shows it and the last-success record is written. A run that fails before it starts uploading MUST NOT touch the destination. Retention MUST decide the age from the copy's folder name, never from the destination's modification time, and MUST NOT delete a folder whose name does not match the copy layout. The database and the files are copied seconds apart, not as one atomic snapshot.

#### Scenario: Scheduled copy
- **WHEN** the timer of `<project>.prod` fires
- **THEN** a new copy with a database dump and one archive per uploads volume exists at the destination, the temporary directory no longer exists, and the journal records the run's success

#### Scenario: Backups without a declared database
- **WHEN** environment `staging` declares `backups` and no `back.database`, and its job runs
- **THEN** the copy holds one archive per uploads volume and no database dump, its manifest records `files`, `catalyst backup list` shows it with the contents `files`, and restoring it touches only the volumes

#### Scenario: SFTP host key changed
- **WHEN** the type is `sftp` and the destination presents a host key different from the declared `host_key`
- **THEN** the run fails before uploading anything, it exits non-zero, a scheduled run's journal records the host-key failure (an on-demand run shows it in the CLI), the temporary directory no longer exists, the last-success record is unchanged (so `catalyst provision audit` keeps reporting the previous copy), and nothing else on the server is changed or deleted

#### Scenario: Upload fails
- **WHEN** the destination refuses the upload
- **THEN** the run exits non-zero, a scheduled run's journal records the failure (an on-demand run shows it in the CLI), the temporary directory no longer exists, and `catalyst backup list` does not show the partial copy

#### Scenario: Successful run on a destination without hashes
- **WHEN** the destination is an SFTP account without a shell, or FTPS, and a run succeeds
- **THEN** the copy was verified byte by byte against the local files, nothing of the copy was downloaded to disk on the server (only the lock and the last-success record are written besides the temporary directory), and the journal holds no error line for the run

#### Scenario: Failure before the upload
- **WHEN** the database dump fails
- **THEN** the run exits non-zero, a scheduled run's journal records the failure (an on-demand run shows it in the CLI), the temporary directory no longer exists, and the destination was not contacted for any write or delete

#### Scenario: Retention fails after the copy is complete
- **WHEN** the new copy is complete and recorded, and deleting an expired copy fails
- **THEN** the run exits non-zero, `catalyst backup run` says that the copy is complete and that the retention failed, `catalyst backup list` shows the new copy, and the last-success record names it

#### Scenario: Retention
- **WHEN** `retention_days` is `7` and the destination holds copies of this identity dated 3, 8 and 30 days ago, plus a folder named `notes`
- **THEN** after the run the copies dated 8 and 30 days ago are deleted, and the copy dated 3 days ago, the new copy and the `notes` folder remain

### Requirement: Each copy has an identity and a fixed place at the destination
Each copy SHALL have an id of 10 characters from the alphabet `23456789abcdefghjkmnpqrstuvwxyz`, generated on the server from `/dev/urandom`. The copy SHALL live at `<path>/<project>/<env>/<YYYYMMDDTHHMMSSZ>-<id>/`, where the date is the UTC start of the run. The folder SHALL hold one database dump `database.dmp` when the environment declares `back.database`, one archive `<volume name>.tar.gz` per uploads volume, where the volume name does not depend on the resource identifiers, and the `manifest`, written last, which records the contents (`db+files` or `files`). A copy without a manifest is not complete.

#### Scenario: Layout of a copy
- **WHEN** a run for project `shop`, environment `prod` and `path: /copies` starts at 2026-10-17 03:00:05 UTC
- **THEN** its folder is `/copies/shop/prod/20261017T030005Z-<id>/`, `<id>` is 10 characters of the alphabet, and the folder holds `database.dmp`, `uploads-public.tar.gz`, `uploads-private.tar.gz` and `manifest`

### Requirement: Backups are isolated per deploy identity
Every server-side part of the backups (the timer, the lock, the temporary and restore directories, the environment's settings and the last-success record) SHALL be keyed by the deploy identity `<project>.<env>`, and the destination configuration by `<project>`. Two identities on one server MUST be able to back up at the same time. A provision of one project MUST NOT change another project's backup timer, configuration or state. Two runs of the same identity MUST NOT overlap: the second one exits non-zero and says that a run is in progress.

#### Scenario: Two projects on one server
- **WHEN** projects `alpha` and `beta` both declare backups for `prod` on the same server, and `beta` is provisioned after `alpha`
- **THEN** both timers exist with their own schedules, `alpha`'s timer, configuration and state are unchanged by `beta`'s run, and both jobs can run at the same moment

#### Scenario: Overlapping run
- **WHEN** `catalyst backup run --env prod` starts while the scheduled job of the same identity is running
- **THEN** the command exits non-zero, says that a backup of that environment is in progress, and the running job is unaffected

### Requirement: Copies are encrypted when declared
With `encryption: true`, the job SHALL encrypt every file of the copy on the server, with the declared encryption password, before it leaves the server, and a restore SHALL decrypt it. Without it, copies are stored as produced. After `encryption` is switched, copies written in the previous mode MUST NOT be listed or restorable with the current mode, and retention MUST still delete them by age. The guide MUST state in a prominent note that losing the encryption password makes every encrypted copy unrecoverable, and what happens to the copies of the previous mode.

#### Scenario: Retention after switching encryption on
- **WHEN** `encryption` was switched from `false` to `true`, `retention_days` is `7`, and the destination holds plain copies dated 3 and 8 days ago
- **THEN** after the next run the copy dated 8 days ago is deleted, the one dated 3 days ago remains, and `catalyst backup list` shows neither of them

#### Scenario: Encrypted copy
- **WHEN** `encryption` is `true` and a copy is taken
- **THEN** the files at the destination are not readable as a PostgreSQL dump or a gzip archive without the password, and `catalyst backup restore` of that copy restores the data

### Requirement: Listing the copies
`catalyst backup list --env <env>` SHALL print the complete copies of that environment's identity at the destination, newest first, each with its id, its date in UTC, its total size and its contents (`db+files` or `files`). It MUST fail when the environment does not declare `backups`, naming `environments.<env>.backups`. A folder whose manifest is missing, empty or unreadable as a manifest is not a copy and is skipped; a manifest that cannot be read at all (a wrong encryption password, the network, the credentials) MUST fail the command with the destination's own message, never hide the copy.

#### Scenario: Two copies
- **WHEN** the destination holds two complete copies of `prod` and one copy without a manifest
- **THEN** the command prints the two complete copies, the newer one first, each with id, UTC date, size and contents

### Requirement: Taking a copy on demand
`catalyst backup run --env <env>` SHALL run the same job as the timer, for that environment's identity, and print the new copy's id. It exits zero only when the job succeeded.

#### Scenario: Copy on demand
- **WHEN** the developer runs `catalyst backup run --env prod`
- **THEN** a new complete copy exists, its id is printed, and `catalyst backup list --env prod` shows it first

### Requirement: Restoring a copy
`catalyst backup restore --env <env> --copy <id>` SHALL restore what that copy contains into the same environment, and nothing else, with no confirmation prompt, in this order:
1. download the copy to a temporary directory on the server, never through the machine that runs the CLI, and verify it against the destination;
2. stop the backend application;
3. when the copy holds a database dump, replace the database with it through Coolify's database import, in one transaction, so a failure leaves the database as it was and the volumes untouched; a copy without a dump leaves the database untouched;
4. make each uploads volume exactly as in the copy: files that are not in the copy are removed;
5. start the backend application;
6. remove the temporary directory, whether the restore succeeded or failed.

An id that is malformed, or that names no complete copy of that identity, MUST stop the command with an error and with nothing changed: no download, no stop. When a step after the stop fails, the restore MUST still try to start the backend, MUST remove the temporary directory, and MUST exit non-zero, naming the step that failed. No scheduled or on-demand backup of the same identity runs during a restore.

#### Scenario: Restore after a data change
- **WHEN** a copy is taken, a row is then changed and an uploaded file is added, and `catalyst backup restore --env prod --copy <that id>` runs
- **THEN** the row holds its value from the copy, the added file no longer exists, the backend runs and answers its health check, and no temporary file remains on the server

#### Scenario: Unknown copy
- **WHEN** `--copy` names an id that no complete copy of `prod` has
- **THEN** the command exits non-zero, the error names the id, and the backend kept running with its database and volumes unchanged

#### Scenario: Import fails
- **WHEN** the database import fails during a restore
- **THEN** the database is as it was before the restore, the volumes are untouched, the backend runs again, no temporary file remains, and the command exits non-zero naming the import

### Requirement: Backup secrets are never exposed
The destination secrets, the encryption password and the per-run Coolify token SHALL NOT appear in any of these places:
- a process argument list, local or remote;
- an environment variable of a process the CLI spawns;
- the CLI log file or console output;
- the server's journal;
- a file, except the root-only destination configuration on the server.

They travel only on the standard input of the remote process. The destination configuration MUST be readable only by root, and root on the server can read the destination credentials, which the guide states. The guide MUST ask for a dedicated credential limited to the destination folder or bucket, with write, read, list and delete rights, the last one because retention deletes old copies.

#### Scenario: Secrets absent from argv and logs
- **WHEN** `catalyst provision` writes the destination configuration and a backup and a restore run
- **THEN** no destination secret, encryption password or token appears in the argument list of any process on the laptop or the server during the run, in `aurora-deploy.log`, in console output or in the journal

#### Scenario: Child processes do not inherit the secrets
- **WHEN** the CLI spawns `ssh`, `scp`, `gh`, `sops` or `git` while `CATALYST_BACKUP_*` secret variables are set
- **THEN** none of those variables is in the child's environment

### Requirement: The audit reports the last successful copy
`catalyst provision audit` SHALL print, for each environment in scope that declares `backups`, the UTC time and id of its last successful copy, or that it has none. The report MUST NOT change the audit's exit code, and the audit MUST NOT contact the destination. A server whose last copy cannot be read produces a warning line naming the host and the environment, and the audit goes on with its other environments and its result unchanged. The audit of a server that has no rclone or no timer yet MUST report them as drift and MUST NOT abort.

#### Scenario: Last copy reported
- **WHEN** the audit runs for an environment whose last successful copy finished at 2026-10-17 03:01:12 UTC
- **THEN** the audit output names the environment, that time and the copy's id

#### Scenario: Never copied
- **WHEN** the audit runs for an environment that declares `backups` and has no successful copy
- **THEN** the audit output says that the environment has no successful copy yet

### Requirement: Backup artifacts are product-agnostic
The backup script, the `backup` role, the unit names, the server paths and the destination layout SHALL name no bounded context or product module. They may refer only to the framework's own names and to the values declared in `aurora.yaml` (the project and environment names, the declared `path`).

#### Scenario: No context name in the backup artifacts
- **WHEN** the `backup` role and its script are searched for the name of every bounded context in the monorepo (`backend/src/@app/*`)
- **THEN** no match is found

### Requirement: Backups are documented
`packages/cli/README.md` SHALL contain a "Backups" section in its deployment guide. It covers:
- the five destination types with their `aurora.yaml` keys, shown inline, and a recommendation of SFTP over FTPS, with the reason (one port that works behind firewalls and NAT; FTPS needs a passive port range and a certificate the server trusts);
- every `CATALYST_BACKUP_*` variable, and the dedicated credential with write, read, list and delete rights;
- `schedule` and `retention_days`;
- `catalyst backup list`, `run` and `restore`, including that a restore replaces what the copy contains (the database when it holds one, and the uploaded files) and has no confirmation prompt;
- for `sftp`, how to obtain and verify `host_key` with `ssh-keyscan`, and that a changed host key makes every copy fail until the declaration is updated;
- the prominent note that a lost encryption password loses every encrypted copy;
- that the database and the files are copied seconds apart, not as one atomic snapshot;
- where failures are logged (the journal) and how to check the last copy (`provision audit`);
- how copies are verified: by hash where the destination supports one; otherwise (FTPS, SFTP without a shell) by downloading the copy once per run and comparing its bytes, which writes nothing to disk and costs a transfer equal to the copy's size.

#### Scenario: Following the guide
- **WHEN** a developer with a deployed environment follows only the "Backups" section
- **THEN** a scheduled copy is taken, `catalyst backup list` shows it, and `catalyst backup restore` of it succeeds
