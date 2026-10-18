## MODIFIED Requirements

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

The copy of an environment holds what the CLI creates for it: the database when `back.database` is declared, and the backend's uploads volumes always. An environment that declares `backups` without `back.database` is valid, and its copies hold the uploads volumes only. An environment that declares `backups` while `deployment.backups.destination` is absent is an error. Every missing or malformed declaration MUST be reported, all of them in one error, before any credential is read or remote action is taken. An unknown `type` MUST name the key and list the five accepted values.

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
