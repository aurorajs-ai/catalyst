## Purpose

This capability defines a daily cron that purges OAuth data that has outlived its usefulness —
expired access and refresh tokens, and credential audit rows past their retention window — so the
o-auth tables do not grow unbounded with security-sensitive data nobody needs any more. It lives
inside the `o-auth` bounded context as ordinary application code (no port/adapter abstraction),
respects configurable per-table retention windows, and guards against duplicate execution in
multi-instance deployments via a PostgreSQL advisory lock, deleting across all three tables
atomically.

## Requirements

### Requirement: Token retention cron resides in the o-auth bounded context

The service MUST live inside the `o-auth` bounded context and MUST NOT introduce an `@aurora → @app`
import inversion (per HR-PORTS-001). Because the cron is concrete OAuth code (OAuth tables, `OAUTH_*`
env vars, three OAuth aggregates), it is placed at `@app/o-auth/shared/services/`, not in the
framework layer, and no port/adapter abstraction is introduced.

#### Scenario: Service file lives under the BC

- **WHEN** the codebase is inspected for `TokenRetentionService`
- **THEN** the file resides at `backend/src/@app/o-auth/shared/services/token-retention.service.ts`
- **AND** no file under `backend/src/@aurora/**` imports from `@app/o-auth/**`

#### Scenario: Registration without export

- **WHEN** the `o-auth` module wires its providers
- **THEN** `TokenRetentionService` is registered as a provider in `OAuthModule`
- **AND** it is not exported from the `@app/o-auth/shared` barrel nor added to the generated
  `OAuthServices` array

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

### Requirement: Single-instance safety via advisory lock

The purge MUST acquire a PostgreSQL transaction-scoped advisory lock on entry so that at most one
instance purges per tick; instances that fail to acquire the lock skip silently and return null.

#### Scenario: Concurrent instance skips

- **WHEN** the cron fires and `pg_try_advisory_xact_lock` reports the lock is NOT acquired
- **THEN** no DELETE is issued
- **AND** the method returns null

### Requirement: Atomic purge transaction

The four deletes MUST run inside a single database transaction; if any delete fails, all roll back
and the next daily tick re-attempts cleanly.

#### Scenario: All deletes commit together

- **WHEN** the cron runs and the lock is acquired
- **THEN** the four deletes execute within one transaction
- **AND** the method returns the per-table deleted counts `{ access, refresh, session, credential }`

### Requirement: Daily purge of ended browser sessions

The daily purge SHALL delete the browser sessions that ended or passed their maximum lifetime. A run is bounded in time: the rows that it does not reach wait for the next run. Before it deletes a session that was not ended explicitly, it SHALL revoke the tokens of that session at their issuer. The revocation SHALL be best-effort: a failure SHALL NOT keep the row, and no database transaction SHALL stay open during a request to the hub.

#### Scenario: Browser closed without a sign-out

- **GIVEN** a user who closed the browser and whose session passed its maximum
- **WHEN** the purge runs
- **THEN** the refresh token is revoked at its issuer and the row is deleted

#### Scenario: The hub does not answer

- **WHEN** the revocation of an expired session fails
- **THEN** the row is deleted, so no copy of the refresh token remains
