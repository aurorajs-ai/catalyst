## MODIFIED Requirements

### Requirement: Daily purge of expired tokens and stale credentials

The cron MUST delete OAuth rows older than the configured retention windows once per day at 03:00
UTC. Access tokens, refresh tokens and hub sessions are purged by `expiresAt`; credential audit rows
are purged by `createdAt`. Windows are configurable via `OAUTH_ACCESS_TOKEN_RETENTION_DAYS`
(default 7), `OAUTH_REFRESH_TOKEN_RETENTION_DAYS` (default 7), `OAUTH_SESSION_RETENTION_DAYS`
(default 7), and `OAUTH_CREDENTIAL_RETENTION_DAYS` (default 90). Refresh tokens MUST be purged
before access tokens, and an access token MUST NOT be purged while any refresh token still
references it, because the refresh grant requires the paired access row.

#### Scenario: Purge with default windows

- **WHEN** the cron runs and the lock is acquired with no overriding env vars
- **THEN** access tokens with `expiresAt` older than 7 days are deleted
- **AND** refresh tokens with `expiresAt` older than 7 days are deleted
- **AND** hub session rows with `expiresAt` older than 7 days are deleted
- **AND** credential rows with `createdAt` older than 90 days are deleted

#### Scenario: Expired access token still referenced by a refresh token is kept

- **WHEN** the cron runs and an access token has `expiresAt` older than the access window
- **AND** a refresh token that has not been purged references it
- **THEN** the access token is NOT deleted
- **AND** a refresh grant presenting that refresh token still succeeds

#### Scenario: Custom retention windows

- **WHEN** the env vars set access=30, refresh=60, session=14, credential=365 days
- **THEN** each table is purged using its corresponding cutoff

### Requirement: Atomic purge transaction

The four deletes MUST run inside a single database transaction; if any delete fails, all roll back
and the next daily tick re-attempts cleanly.

#### Scenario: All deletes commit together

- **WHEN** the cron runs and the lock is acquired
- **THEN** the four deletes execute within one transaction
- **AND** the method returns the per-table deleted counts `{ access, refresh, session, credential }`
