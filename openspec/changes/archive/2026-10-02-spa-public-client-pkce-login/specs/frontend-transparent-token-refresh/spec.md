## MODIFIED Requirements

### Requirement: Only user operations trigger a refresh

Refresh SHALL be attempted only for GraphQL user (Bearer) operations. The token endpoint calls — code exchange, refresh grant and revocation — SHALL be plain REST requests to `/o-auth/token` and `/o-auth/revoke` that do not traverse the Apollo link chain, so a failed exchange, a failed revocation or the refresh grant itself can never re-enter the refresh path. The refresh grant SHALL be a form-urlencoded `POST {environment.api.rest}/o-auth/token` with `grant_type=refresh_token`, `refresh_token` and `client_id`, with no `Authorization` header, issued only by the session recovery coordinator.

#### Scenario: Failed login does not trigger refresh

- **WHEN** the code exchange at `/auth/callback` fails
- **THEN** the client does NOT attempt a token refresh

#### Scenario: Failed refresh does not trigger another refresh

- **WHEN** the refresh grant answers `invalid_grant`
- **THEN** the client does NOT attempt another token refresh
- **AND** the coordinator takes its terminal path

#### Scenario: The refresh grant is a public-client REST request

- **WHEN** the coordinator refreshes the session
- **THEN** exactly one form-urlencoded request reaches `/api/o-auth/token` with `grant_type=refresh_token`, the stored refresh token and the `client_id`
- **AND** the request carries no `Authorization` header and no GraphQL operation is sent for it
