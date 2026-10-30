## MODIFIED Requirements

### Requirement: Self-service operations act only on the token's account

The self-service operations `iamUpdateMeAccount`, `iamChangePasswordMeAccount`, `iamMeAvatarAccount`,
`iamAddMeMetaItems` and `iamRemoveMeMetaItems` SHALL resolve the target account exclusively from the authenticated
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

### Requirement: The owner adds and removes items in the catalogued lists of their user meta

`iamAddMeMetaItems` and `iamRemoveMeMetaItems` SHALL accept a `meta` key and one item or a list of
items, and SHALL add them to, or remove them from, the list stored under that key of the `meta` of the
owner's user (implements BR-IAM-ACCOUNT-009). The key SHALL be declared in the catalog of owner-writable
`meta` keys of `iam`; a key outside the catalog SHALL be refused. Each catalog entry SHALL declare a
validator for its items and MAY declare an identity path: a dot path (`id`, `person.id`) whose value
identifies an object item. An entry without an identity path SHALL compare items by their value, which
fits primitive items. Every item SHALL be validated before anything is written; one invalid item
SHALL refuse the whole request. Adding an item whose identity is already in the list SHALL leave that
item unchanged, so adding is idempotent; removing an item whose identity is not in the list SHALL
change nothing. Each operation SHALL write only the list under its key, SHALL keep every other key of
`meta` unchanged and SHALL write no other column. The account the owner reads with `iamMeAccount`
SHALL carry the updated `meta`. Each operation SHALL return the resulting list under its key.

The catalog SHALL declare the key `tours`: a list of guided-tour identifiers compared by value, each
matching `^[a-z0-9-]+(\.[a-z0-9-]+){1,3}$` with at most 120 characters.

#### Scenario: A tour is recorded without touching other preferences

- **GIVEN** the owner's user `meta` is `{ "theme": "dark" }`
- **WHEN** the owner adds `iam.account.list` to `tours`
- **THEN** `meta` is `{ "theme": "dark", "tours": ["iam.account.list"] }`

#### Scenario: Adding an item twice changes nothing

- **WHEN** the owner adds `iam.account.list` to `tours` and it is already in the list
- **THEN** the list keeps one `iam.account.list` entry

#### Scenario: Object items are deduplicated by the identity path

- **GIVEN** a catalogued key with identity path `person.id` whose list holds an item with `person.id` = 1
- **WHEN** the owner adds two items, one with `person.id` = 1 and one with `person.id` = 2
- **THEN** only the item with `person.id` = 2 is appended

#### Scenario: An item is removed by its identity

- **GIVEN** a catalogued key with identity path `id` whose list holds items with `id` 1 and 2
- **WHEN** the owner removes an item with `id` = 1
- **THEN** the list holds only the item with `id` = 2

#### Scenario: A key outside the catalog is refused

- **WHEN** the owner adds an item to the key `managedBy`
- **THEN** the request fails validation and `meta` is unchanged

#### Scenario: A malformed item is refused

- **WHEN** the owner adds to `tours` an identifier longer than the allowed length or outside the
  allowed characters, alone or inside a list of valid identifiers
- **THEN** the request fails validation and `meta` is unchanged

#### Scenario: Other keys of meta cannot be written through these operations

- **WHEN** a REST body to the add endpoint carries `meta: { "managedBy": "x" }` along with a catalogued
  key and a valid item
- **THEN** only the item is added and no other key of `meta` changes
