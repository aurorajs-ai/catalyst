# iam-account-self-service Specification

## Purpose
Lets an authenticated user read and change their own account data, their own profile photo and their
own password, always acting on the account of the presented token and never on an account named by
the request.

## Requirements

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

### Requirement: The profile update accepts only the owner's personal data

`iamUpdateMeAccount` SHALL accept only `email`, `username` and a `user` block with `name`, `surname`,
`mobile`, `langId` and `avatar`. It SHALL NOT accept, and SHALL never write, a password, roles,
tenants, scopes, tags, `isActive`, `type`, `clientId`, `code`, `managedBy` or any derived column
(BR-IAM-ACCOUNT-003); keys outside the accepted set that arrive in a REST body SHALL be ignored. Email
and username SHALL keep their uniqueness rules: a value already used by another account SHALL be
rejected with HTTP 409 and the translated error `iam.error.uniqueEmail` or `iam.error.uniqueUsername`,
in a body carrying `statusCode`, `message`, `translation` and `params`. The operation SHALL return the
updated account. The user block SHALL only be applied to an account that has a user.

#### Scenario: Personal data is updated

- **WHEN** the owner sends a new `email`, `username`, `user.name`, `user.surname`, `user.mobile` and `user.langId`
- **THEN** all six values are persisted and returned in the updated account

#### Scenario: Privileged fields in a REST body are not written

- **WHEN** the owner posts to the REST update-me endpoint a body carrying `roleIds`, `tenantIds`, `scopes`, `isActive: false` and `user.password` along with a new `user.name`
- **THEN** only the name changes, the roles, tenants, scopes, active flag and password are unchanged, and no session is revoked

#### Scenario: A taken email is refused

- **GIVEN** another account already uses `taken@example.com`
- **WHEN** the owner sets `email` to `taken@example.com`
- **THEN** the request fails with HTTP 409, the error body carries `statusCode: 409`, `translation: 'iam.error.uniqueEmail'` and `params.email`, and nothing is written

#### Scenario: Keeping one's own email is not a collision

- **WHEN** the owner sends the email the account already has
- **THEN** the update succeeds

### Requirement: The profile photo is a validated image data URI

The `user.avatar` field of `iamUpdateMeAccount` SHALL accept either `null`, which removes the photo, or
a string of the form `data:<mimetype>;base64,<payload>`, which replaces it. The server SHALL accept
only the mimetypes `image/png`, `image/jpeg` and `image/webp` — `image/svg+xml`, which can carry
script, and every other type SHALL be refused. The payload SHALL be strict base64; the decoded bytes
SHALL start with the signature of the declared type (PNG `89 50 4E 47 0D 0A 1A 0A`, JPEG `FF D8 FF`,
WebP `RIFF` at offset 0 and `WEBP` at offset 8); and the decoded size SHALL be at most 65 536 bytes.
Each refusal SHALL be HTTP 400 with its own translated error, in a body carrying `statusCode`,
`message`, `translation` and `params`, and SHALL write nothing: `iam.error.avatarMalformed` (not a
data URI, or malformed base64), `iam.error.avatarInvalidType` (type outside the allowlist, with
`params.mimetype`), `iam.error.avatarContentMismatch` (signature does not match the declared type)
and `iam.error.avatarTooLarge` (decoded size above the limit, with `params.maxBytes`). An accepted
value SHALL be stored as received.

#### Scenario: A valid WebP photo is stored

- **WHEN** the owner sends `user.avatar` = a `data:image/webp;base64,` URI of a 20 KB WebP image
- **THEN** the value is persisted unchanged and returned on the user's next own-photo read

#### Scenario: Removing the photo

- **GIVEN** the owner has a photo
- **WHEN** the owner sends `user.avatar: null`
- **THEN** the stored photo is `null`

#### Scenario: SVG is refused

- **WHEN** the owner sends a `data:image/svg+xml;base64,` URI
- **THEN** the request fails with HTTP 400, `translation: 'iam.error.avatarInvalidType'` and `params.mimetype: 'image/svg+xml'`, and nothing is written

#### Scenario: Content that does not match the declared type is refused

- **WHEN** the owner sends `data:image/png;base64,` followed by the base64 of a JPEG file
- **THEN** the request fails with HTTP 400 and `translation: 'iam.error.avatarContentMismatch'`

#### Scenario: An oversized photo is refused

- **WHEN** the owner sends a valid PNG data URI whose decoded size is 65 537 bytes
- **THEN** the request fails with HTTP 400, `translation: 'iam.error.avatarTooLarge'` and `params.maxBytes: 65536`

#### Scenario: Malformed input is refused

- **WHEN** the owner sends `https://example.com/a.png`, or a data URI whose payload is not valid base64
- **THEN** the request fails with HTTP 400 and `translation: 'iam.error.avatarMalformed'`

### Requirement: The owner reads their own photo through a dedicated query

`iamMeAvatarAccount` SHALL return the photo of the token's account user, read from the database, or
`null` when there is none (or the account has no user). The photo SHALL NOT be carried in the
authenticated principal or its cache.

#### Scenario: The own photo is returned

- **GIVEN** the owner has a stored photo
- **WHEN** the owner calls `iamMeAvatarAccount`
- **THEN** the response is the stored data URI

#### Scenario: A new photo is visible right away

- **WHEN** the owner updates `user.avatar` and then calls `iamMeAvatarAccount` with the same token
- **THEN** the response is the new data URI

### Requirement: Listings do not carry the photo

The user and account listings SHALL NOT return the photo: the rows of `iamPaginateUsers` SHALL omit
`avatar`, the rows of `iamPaginateAccounts` SHALL omit `user.avatar`, and the frontend's generated
user and account fragments SHALL NOT select it, so a page of rows does not carry the images.

#### Scenario: A user page carries no photo

- **GIVEN** users with stored photos
- **WHEN** an administrator paginates users
- **THEN** no row carries an `avatar` value

#### Scenario: An account page with users carries no photo

- **GIVEN** accounts whose users have stored photos
- **WHEN** an administrator paginates accounts loading the `user` relation
- **THEN** no row's `user` carries an `avatar` value

### Requirement: Changing the own password requires the current one

`iamChangePasswordMeAccount(currentPassword, newPassword)` SHALL verify `currentPassword` against the
account's stored hash with the same verifier the sign-in uses, and SHALL write `newPassword` only when
the verification succeeds, in the same operation. The new password SHALL be persisted as a bcrypt
hash, never as plain text, and SHALL never be returned (BR-IAM-USER-001). A failed verification SHALL
be rejected with HTTP 400 and the translated error `iam.error.wrongCurrentPassword`, with the same
body whether the password was wrong or the account is locked, so the response does not reveal the
lock state. The error body SHALL carry `statusCode`, `message` and `translation`. A failed
verification SHALL count as a failed login attempt (BR-IAM-USER-003) and run the same single
bcrypt comparison (BR-IAM-USER-004).

#### Scenario: The right current password changes the password

- **WHEN** the owner calls `iamChangePasswordMeAccount` with the correct `currentPassword` and a `newPassword`
- **THEN** the operation returns `true`
- **AND** the stored password is a bcrypt hash that matches `newPassword`

#### Scenario: A wrong current password is refused and counted

- **GIVEN** the owner's user has `failedLoginAttempts = 0`
- **WHEN** the owner calls the operation with a wrong `currentPassword`
- **THEN** the request fails with HTTP 400 and `translation: 'iam.error.wrongCurrentPassword'`
- **AND** the stored password is unchanged
- **AND** `failedLoginAttempts` is `1`

#### Scenario: A locked account answers like a wrong password

- **GIVEN** the owner's user is locked (`lockedUntil` in the future)
- **WHEN** the owner calls the operation with the correct `currentPassword`
- **THEN** the response is identical to the wrong-password response and the password is unchanged

#### Scenario: The password is never accepted elsewhere in self-service

- **WHEN** the owner sends a password through `iamUpdateMeAccount`
- **THEN** the password is not written (see the profile update requirement)

### Requirement: A self-service password change ends every session, the current one included

After a successful `iamChangePasswordMeAccount`, in the same request, the system SHALL revoke every
access token, refresh token and hub session of the account, including the token used to make the
call (BR-IAM-ACCOUNT-006). If the revocation fails, the request SHALL fail, with the new password
already stored.

#### Scenario: The calling token stops working

- **GIVEN** the owner is authenticated with access token T and holds a refresh token and a hub session
- **WHEN** the owner changes the password successfully with T
- **THEN** the next request with T is rejected with HTTP 401 `invalid_token`
- **AND** the refresh token fails the refresh grant
- **AND** the hub session no longer authenticates `/authorize`

#### Scenario: A failed verification revokes nothing

- **WHEN** the owner calls the operation with a wrong `currentPassword`
- **THEN** no token or session of the account changes

### Requirement: The account owner may use the profile even when the account is managed

The self-service operations SHALL succeed for the account of the token even when that account has a
non-null `managedBy`, because the owner acting on their own data is not the IAM administration API
the managing module reserves (successor of BR-IAM-ACCOUNT-005). The administration operations
(update-by-id, bulk update, delete) SHALL stay reserved to the managing module.

#### Scenario: A managed account updates its own profile

- **GIVEN** account A has `managedBy = business-partner-portal`
- **WHEN** A calls `iamUpdateMeAccount` with a new `user.mobile`
- **THEN** the mobile is updated and `managedBy` is unchanged

#### Scenario: A managed account changes its own password

- **GIVEN** account A has `managedBy = business-partner-portal`
- **WHEN** A changes its password with the correct current password
- **THEN** the change succeeds

### Requirement: The profile photo column holds the data URI

`IamUser.avatar` SHALL be a nullable text value holding the photo's data URI. The migration that
changes the column SHALL keep an existing value only when it is already a valid image data URI of an
allowed type and SHALL set every other non-null value to `NULL`, because the former values were URLs
or paths that no screen ever wrote.

#### Scenario: A former URL becomes null

- **GIVEN** a user whose `avatar` was `https://cdn.example.com/a.png` before the migration
- **WHEN** the migration runs
- **THEN** the user's `avatar` is `null`

#### Scenario: Null stays null

- **GIVEN** a user with no avatar before the migration
- **WHEN** the migration runs
- **THEN** the user's `avatar` is `null`

### Requirement: The client-side current-password check no longer exists

The `iamCheckPasswordMeAccount` query and its REST endpoint SHALL NOT exist. Verifying the current
password happens only inside `iamChangePasswordMeAccount`.

#### Scenario: The query is gone

- **WHEN** a client calls `iamCheckPasswordMeAccount`
- **THEN** the request fails GraphQL validation because the field does not exist

### Requirement: Self-service writes refresh the authenticated principal

After a successful `iamUpdateMeAccount`, the cached principal of the account SHALL be evicted, so the
next request (including `iamMeAccount`) sees the new values without waiting for the cache to expire.

#### Scenario: The new name is visible right away

- **WHEN** the owner updates `user.name` and then calls `iamMeAccount` with the same token
- **THEN** `iamMeAccount` returns the new name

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
