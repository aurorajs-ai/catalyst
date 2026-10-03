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

`iamMeAccount` SHALL resolve the account from the authenticated request context (`req.user` / the `AuthenticatedAccount` populated by the active strategy's account loader) and MUST NOT re-fetch it from the local database, so the query behaves identically across `OAUTH_STRATEGY` values. Under the local-provider strategy the principal SHALL carry, besides the account identity, the user's `id`, `name`, `surname`, `langId` and `mobile`, so the profile and the user menu can be filled from this query. The principal SHALL NOT carry the user's photo, which is read through `iamMeAvatarAccount` (capability `iam-account-self-service`). A self-service write that changes any of the carried values SHALL evict the cached principal, so the next `iamMeAccount` returns the new values.

#### Scenario: Returns identity fields from context
- **WHEN** `iamMeAccount` resolves for an authenticated principal
- **THEN** the returned account exposes the principal's `email`, `username`, and `user` name as held in the request context

#### Scenario: Returns the profile fields of the user
- **GIVEN** the local-provider strategy and a user with a mobile and a language
- **WHEN** `iamMeAccount` resolves for that user's account
- **THEN** the returned `user` exposes `mobile` and `langId` with their persisted values

#### Scenario: The principal does not carry the photo
- **GIVEN** a user with a stored photo
- **WHEN** the account loader builds that account's principal
- **THEN** the principal (and its cache entry) holds no photo

#### Scenario: No local database read for the account
- **WHEN** `iamMeAccount` builds its response
- **THEN** it uses the context account and does not call the account find-by-id service

#### Scenario: A self-service update is visible on the next call
- **WHEN** the owner updates their profile and then calls `iamMeAccount` with the same token
- **THEN** the response carries the updated values
