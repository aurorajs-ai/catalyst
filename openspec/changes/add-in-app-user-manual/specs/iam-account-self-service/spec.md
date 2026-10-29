## MODIFIED Requirements

### Requirement: Self-service operations act only on the token's account

The self-service operations `iamUpdateMeAccount`, `iamChangePasswordMeAccount`, `iamMeAvatarAccount`
and `iamUpdateMeTourState` SHALL resolve the target account exclusively from the authenticated
principal of the request. Their public input SHALL NOT declare an account or user identifier, and an
identifier sent anyway (in a REST body) SHALL be ignored: it never selects the target and is never
written. Each operation SHALL require a valid access token and SHALL NOT require any permission, so
any authenticated account can manage its own profile.

#### Scenario: The token's account is the one written

- **GIVEN** account A is authenticated
- **WHEN** A calls `iamUpdateMeAccount` with a new `user.name`
- **THEN** the name of A's user is updated and no other account changes

#### Scenario: An identifier in the REST body is ignored

- **GIVEN** account A is authenticated and account B exists
- **WHEN** A posts to the REST update-me endpoint a body carrying `id` = B's id and a new `username`
- **THEN** A's username is updated and B is unchanged

#### Scenario: The GraphQL input has no identifier

- **WHEN** a GraphQL client sends `id` inside the `iamUpdateMeAccount` payload
- **THEN** the request fails document validation and nothing is written

#### Scenario: No permission is needed

- **GIVEN** an authenticated account that holds no `iam.account.*` permission
- **WHEN** it calls any of the self-service operations with valid input
- **THEN** the operation is not refused for lack of permission

#### Scenario: An unauthenticated call is refused

- **WHEN** a request without a valid access token calls any of the self-service operations
- **THEN** it is rejected with HTTP 401 and nothing is written

## ADDED Requirements

### Requirement: The owner records the guided tours they have seen

`iamUpdateMeTourState` SHALL accept one tour identifier and SHALL add it to the list of seen tours
stored under the `tours` key of the `meta` of the owner's user (implements BR-IAM-ACCOUNT-009). It
SHALL write no other key of `meta` and no other column, SHALL keep every other key of `meta`
unchanged, and SHALL be idempotent: recording a tour already in the list leaves the list unchanged.
The tour identifier SHALL be validated against a fixed format and length before it is written. The
account the owner reads with `iamMeAccount` SHALL carry the list of seen tours.

#### Scenario: A tour is recorded without touching other preferences

- **GIVEN** the owner's user `meta` is `{ "theme": "dark" }`
- **WHEN** the owner records the tour `iam.account.list`
- **THEN** `meta` is `{ "theme": "dark", "tours": ["iam.account.list"] }`

#### Scenario: Recording a tour twice changes nothing

- **WHEN** the owner records `iam.account.list` and it is already in the list
- **THEN** the list keeps one `iam.account.list` entry

#### Scenario: A malformed identifier is refused

- **WHEN** the owner sends a tour identifier longer than the allowed length or outside the allowed
  characters
- **THEN** the request fails validation and `meta` is unchanged

#### Scenario: Other keys of meta cannot be written through this operation

- **WHEN** a REST body to the tour-state endpoint carries `meta: { "managedBy": "x" }` along with a
  tour identifier
- **THEN** only the tour is recorded and no other key of `meta` changes
