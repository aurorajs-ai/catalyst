# iam-me-account Specification

## Purpose
TBD - created by archiving change add-iam-me-account. Update Purpose after archive.
## Requirements
### Requirement: Authenticated account self-query

The system SHALL expose an `iamMeAccount` query over both REST and GraphQL that returns the single account of the currently authenticated principal, scaffolded as an `additionalApi` on the `account` aggregate.

#### Scenario: GraphQL query returns the current account
- **WHEN** an authenticated client calls the `iamMeAccount` GraphQL query
- **THEN** it receives a single `IamAccount` object for the authenticated principal

#### Scenario: REST endpoint returns the current account
- **WHEN** an authenticated client calls the REST `iamMeAccount` endpoint
- **THEN** it receives the authenticated principal's account

### Requirement: Authenticated-only authorization

`iamMeAccount` SHALL require a valid JWT but MUST NOT require any specific permission (no `iam.account.get` gate), so any authenticated principal can read their own account.

#### Scenario: Unauthenticated request is rejected
- **WHEN** a request without a valid JWT calls `iamMeAccount`
- **THEN** it is rejected as unauthorized

#### Scenario: Authenticated principal without account permissions succeeds
- **WHEN** an authenticated principal that lacks `iam.account.get` calls `iamMeAccount`
- **THEN** the query succeeds and returns their account (no forbidden error)

### Requirement: Account resolved from request context

`iamMeAccount` SHALL resolve the account from the authenticated request context (`req.user` / the `AuthenticatedAccount` populated by the active strategy's account loader) and MUST NOT re-fetch it from the local database, so the query behaves identically across `OAUTH_STRATEGY` values.

#### Scenario: Returns identity fields from context
- **WHEN** `iamMeAccount` resolves for an authenticated principal
- **THEN** the returned account exposes the principal's `email`, `username`, and `user` name as held in the request context

#### Scenario: No local database read for the account
- **WHEN** `iamMeAccount` builds its response
- **THEN** it uses the context account and does not call the account find-by-id service
