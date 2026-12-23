# Spec Delta

## ADDED Requirements

### Requirement: Daily purge of ended browser sessions

The daily purge SHALL delete the browser sessions that ended or passed their maximum lifetime. A run is bounded in time: the rows that it does not reach wait for the next run. Before it deletes a session that was not ended explicitly, it SHALL revoke the tokens of that session at their issuer. The revocation SHALL be best-effort: a failure SHALL NOT keep the row, and no database transaction SHALL stay open during a request to the hub.

#### Scenario: Browser closed without a sign-out

- **GIVEN** a user who closed the browser and whose session passed its maximum
- **WHEN** the purge runs
- **THEN** the refresh token is revoked at its issuer and the row is deleted

#### Scenario: The hub does not answer

- **WHEN** the revocation of an expired session fails
- **THEN** the row is deleted, so no copy of the refresh token remains
