# tools-file-storage-catalog Specification

## Purpose

A platform-wide catalog of write-only file storages in the `tools` bounded context: each row is one remote place
files can be written to, with a provider, an encrypted secret that always carries its own credentials, a server-maintained
status, a connection test, and a technical port through which any other bounded context writes by file storage id
without ever holding a connection.

## Requirements

### Requirement: A file storage is a named place with a provider and an encrypted secret

The catalog SHALL store one file storage per row with a name, a provider, a secret and a status. The provider SHALL
be one of the values the platform implements; today that set SHALL contain only `SFTP`, and a provider value outside it
SHALL be rejected with a validation error naming the provider. The secret SHALL be a JSON document whose format belongs
to the provider's adapter. The catalog SHALL NOT be scoped by tenant. Credentials SHALL always be explicit inside the
secret: a file storage SHALL NOT use ambient credentials (platform identity, managed identity, role) and SHALL NOT read
any value from the environment files.

#### Scenario: Creating an SFTP file storage

- **WHEN** a file storage is created with provider `SFTP` and a valid secret
- **THEN** it is stored with that provider and an encrypted secret, and appears in the catalog list

#### Scenario: A provider outside the supported set

- **WHEN** a file storage is saved with provider `AZURE_BLOB`
- **THEN** the save is rejected with a validation error naming the provider and nothing is stored

#### Scenario: A secret without credentials

- **WHEN** an SFTP secret is saved without its `credential` block
- **THEN** the save is rejected naming `credential` and nothing is stored; no credential is ever taken from the environment

### Requirement: A secret is validated by its adapter's parser and stored encrypted

On create and update, a non-empty secret SHALL be validated with the same parser the provider's adapter uses when it
connects — there SHALL NOT be a second, separate schema — and SHALL be rejected with a validation error that names the
offending field and never contains any value of the secret; a valid secret SHALL be encrypted before it is stored, and
nothing SHALL be written when validation fails. A provider that changes SHALL require a non-empty secret in the same
request. An update that omits the secret SHALL leave the stored secret and the status untouched; the secret column is
mandatory, so an empty string is rejected as invalid and the admin screen omits an empty secret instead of sending it.
No read of the catalog SHALL
return a secret, in clear or encrypted, and no secret SHALL be usable in a filter or an order. Implements the
file storage secret rule declared in this change.

#### Scenario: A malformed secret names the field

- **WHEN** an SFTP secret is saved with `port: 70000`
- **THEN** the save is rejected naming `port`, the message contains neither `70000` nor any other value of the secret, and nothing is stored

#### Scenario: A valid secret is stored encrypted

- **WHEN** a valid SFTP secret is saved
- **THEN** the stored value is ciphertext, and reading the file storage returns no secret

#### Scenario: Editing the name keeps the secret

- **WHEN** a file storage is updated with a new name and no secret in the payload
- **THEN** the stored secret and the status are unchanged

#### Scenario: The edit form omits an empty secret

- **WHEN** an administrator saves the edit form with the secret field left empty
- **THEN** the update payload carries no `secret` property

#### Scenario: Filtering by the secret is refused

- **WHEN** a client queries file storages with a `where` on the secret
- **THEN** the query is rejected

### Requirement: The status is maintained by the server

The file storage status SHALL be one of `CONFIGURED`, `VERIFIED` and `CONNECTION_ERROR`, and SHALL be written only by the
server: a client payload that carries a status SHALL be rejected. Saving a new non-empty secret SHALL set the status to
`CONFIGURED`; a successful connection test SHALL set it to `VERIFIED`; a failed connection test SHALL set it to
`CONNECTION_ERROR`. This holds whether the test is run from the tools screen or through the archive connection test of a
consumer. A failed write through the writer port SHALL NOT change the status. Implements the file storage status rule
declared in this change.

#### Scenario: A new secret resets a failing file storage

- **WHEN** a file storage in `CONNECTION_ERROR` is saved with a new valid secret
- **THEN** its status becomes `CONFIGURED`

#### Scenario: The client cannot set the status

- **WHEN** a create or update payload includes `status`
- **THEN** the request is rejected and nothing is written

#### Scenario: A failed write leaves the status alone

- **WHEN** a consumer writes through the port and the write fails with a transport error while the status is `VERIFIED`
- **THEN** the status stays `VERIFIED`

#### Scenario: The test run from a consumer updates the status

- **WHEN** a consumer's archive connection test delegates to the file storage test and the test succeeds
- **THEN** the file storage status becomes `VERIFIED`, exactly as if the test had run from the tools screen

### Requirement: The secret template of each provider is served by the catalog

The catalog SHALL expose, for a provider, the JSON template of that adapter's secret: every field the adapter's parser
requires, with placeholder values chosen so that the unedited template does not pass the parser and is therefore never
stored. Choosing a provider in the form SHALL fill the secret field with that template; on edit the secret field SHALL
start empty and SHALL offer an action that reloads the template of the selected provider. A provider outside the
supported set SHALL be rejected.

#### Scenario: The template of a new file storage

- **WHEN** a user creating a file storage selects `SFTP`
- **THEN** the secret field is filled with a JSON object with `host`, `port`, `timeoutSeconds`, `basePath`, `hostKeyFingerprint` and a `credential` of type `PASSWORD` with `username` and `password`

#### Scenario: An unedited template is not stored

- **WHEN** the user saves the template exactly as it was loaded
- **THEN** the save is rejected naming a field that still holds its placeholder, and nothing is stored

#### Scenario: An unsupported provider has no template

- **WHEN** the template of `AWS_S3` is requested
- **THEN** the request is rejected

### Requirement: A file storage can be tested from the catalog

The catalog SHALL test a file storage by connecting with its stored secret and writing a probe file through the same path
a real write uses, and SHALL record the outcome in the status. The probe SHALL NEVER be deleted by the test. The
response SHALL report success or the failure code of the writer port, with no secret, host key, credential or provider
text in it. A secret that cannot be decrypted with the platform key SHALL be reported as `INVALID_CREDENTIALS` without
contacting the remote server.

#### Scenario: A correct configuration

- **WHEN** the test runs against a file storage whose server accepts the secret
- **THEN** a probe file exists under the file storage root, the response reports success and the status becomes `VERIFIED`

#### Scenario: The probe is left in place

- **WHEN** a test succeeds
- **THEN** no delete is issued against the remote server

#### Scenario: Rejected credentials

- **WHEN** the server rejects the stored credential during the test
- **THEN** the response reports `INVALID_CREDENTIALS` and the status becomes `CONNECTION_ERROR`

#### Scenario: A secret that cannot be decrypted

- **WHEN** the stored secret cannot be decrypted with the platform key
- **THEN** the response reports `INVALID_CREDENTIALS` without contacting the server, and the status becomes `CONNECTION_ERROR`

### Requirement: Other bounded contexts write through a file storage without seeing its secret

The `tools` bounded context SHALL publish a write-only port, in supplier territory and consumer-agnostic, through which
any bounded context writes a file to a file storage identified by id. The port SHALL expose only `write` and
`testConnection`, and no folder operation, listing, read or delete. A write SHALL take the file storage id, a path
relative to the file storage's root, the content as a stream and an explicit `onConflict` of `fail` or `overwrite` with no
default, and SHALL return `{ path, providerRef? }`. The secret and any credential SHALL never cross the port: the
caller passes only the file storage id. A write SHALL be complete-or-absent: the file at the final path is either the
whole content or does not exist from this write. The adapter SHALL create the parent folders the path needs. A failure
SHALL be of kind `CONFIGURATION`, `TRANSPORT` or `CONFLICT` and SHALL carry exactly one code of that kind:
`CONFIGURATION` with `INVALID_SECRET` (the stored secret no longer passes the parser), `INVALID_CREDENTIALS` (the server
refuses the login, or the secret cannot be decrypted) or `HOST_KEY_MISMATCH`; `TRANSPORT` with `CONNECTION_FAILED` or
`WRITE_FAILED`; `CONFLICT` with `TARGET_EXISTS`. A path that is not relative or that contains `.` or `..` segments SHALL
be rejected as a caller error before any server is contacted. An id not in the catalog SHALL be rejected with the
file storage-not-found error.

#### Scenario: A write returns the final path

- **WHEN** a consumer writes `2026/11/invoice.pdf` with `onConflict: 'fail'` to a file storage and the target does not exist
- **THEN** the file exists under the file storage root at that path with the full content, and the result carries `path`

#### Scenario: Missing parent folders are created

- **WHEN** a consumer writes to a path whose parent folders do not exist
- **THEN** the write succeeds and the folders exist, with no folder operation exposed on the port

#### Scenario: Conflict with fail

- **WHEN** a consumer writes to a path that already exists with `onConflict: 'fail'`
- **THEN** the write rejects with `CONFLICT` / `TARGET_EXISTS` and the existing file is unchanged

#### Scenario: Conflict with overwrite

- **WHEN** a consumer writes to a path that already exists with `onConflict: 'overwrite'`
- **THEN** the file at the path holds the new content in full

#### Scenario: An interrupted write leaves no partial file

- **WHEN** the stream or the connection fails halfway through a write
- **THEN** the write rejects with `TRANSPORT` (`CONNECTION_FAILED` or `WRITE_FAILED`) and no file with partial content exists at the final path

#### Scenario: A secret that cannot be decrypted

- **WHEN** a consumer writes to a file storage whose secret cannot be decrypted
- **THEN** the write rejects with `CONFIGURATION` / `INVALID_CREDENTIALS` and the error carries no secret value

#### Scenario: A secret that no longer parses

- **WHEN** a consumer writes to a file storage whose stored secret no longer passes the provider's parser
- **THEN** the write rejects with `CONFIGURATION` / `INVALID_SECRET` and the error carries no secret value

#### Scenario: An unknown id

- **WHEN** a consumer writes to an id that is not in the catalog
- **THEN** the call rejects with the file storage-not-found error

### Requirement: The SFTP adapter authenticates the server before the credentials

The SFTP secret SHALL carry `host`, `port` (default 22), an optional `timeoutSeconds` (integer from 1 to 3600, default 20), `basePath`, a mandatory `hostKeyFingerprint` in the form
`SHA256:<base64>`, and a `credential` whose only supported `type` is `PASSWORD`, with `username` and `password`. A
secret without `hostKeyFingerprint`, with a value not in that form, or with another credential type SHALL be rejected as
invalid. The adapter SHALL verify the server host key against `hostKeyFingerprint` before any credential is sent and
SHALL abort the connection on a mismatch, reporting `CONFIGURATION` / `HOST_KEY_MISMATCH`. A write SHALL go to a
temporary name in the target folder and be renamed to the final name only when the content is complete. With
`onConflict: 'fail'` the rename SHALL be a plain SFTP rename, which does not replace an existing target; when the target
exists, before the upload or after a lost race, the write SHALL reject with `CONFLICT` / `TARGET_EXISTS`. With
`onConflict: 'overwrite'` on a server that advertises the `posix-rename@openssh.com` extension, the rename SHALL use it,
which replaces the target atomically, so the previous file is never deleted and stays complete until it is replaced. On a
server that does not advertise it, an absent target SHALL be written with a plain rename; an existing target SHALL be
renamed to a backup name in the same folder, the temporary file renamed to the target and the backup deleted; if the
rename of the temporary file fails, the backup SHALL be renamed back to the target, so the previous content is never
deleted; a failed delete of the backup SHALL NOT fail the write. On a failed write the adapter SHALL delete only its own
temporary file. The connection test SHALL write its probe through the `overwrite` path. A relative path SHALL resolve under `basePath` and
SHALL NOT escape it. `timeoutSeconds` SHALL be an inactivity window, not a total duration: it SHALL bound the handshake
and every SFTP request, including the SFTP initialisation after authentication (failing as `CONNECTION_FAILED`), and for an upload it SHALL restart each time the server accepts more of the content. When the window
expires the adapter SHALL end the connection and the write SHALL fail as `TRANSPORT` / `WRITE_FAILED`, so the caller can
retry; the cleanup after an expiry SHALL NOT wait on the ended connection. The connection test SHALL inherit the window.
An invalid `timeoutSeconds` SHALL be rejected as invalid naming the field and never its value.

#### Scenario: A missing fingerprint is rejected

- **WHEN** an SFTP secret is saved without `hostKeyFingerprint`
- **THEN** the save is rejected naming `hostKeyFingerprint`

#### Scenario: A mismatching host key

- **WHEN** the server presents a host key whose fingerprint differs from `hostKeyFingerprint`
- **THEN** the connection is aborted before the username or password is sent and the call fails as `CONFIGURATION` / `HOST_KEY_MISMATCH`

#### Scenario: A server that stops answering fails as transport

- **WHEN** the server accepts the connection but does not answer an SFTP request for `timeoutSeconds`
- **THEN** the connection is ended and the write fails as `TRANSPORT` / `WRITE_FAILED`, without waiting for the cleanup

#### Scenario: A server that never starts the SFTP subsystem

- **WHEN** authentication succeeds but the server does not answer the SFTP subsystem request for `timeoutSeconds`
- **THEN** the connection is closed and the call fails as `TRANSPORT` / `CONNECTION_FAILED`

#### Scenario: A moving upload does not time out

- **WHEN** a large file is uploaded, even as a single buffer, and the server accepts more of it at least every `timeoutSeconds`, for longer than `timeoutSeconds` in total
- **THEN** the write succeeds

#### Scenario: The timeout defaults to 20 seconds

- **WHEN** an SFTP secret is saved without `timeoutSeconds`
- **THEN** it is accepted and a 20 second window applies

#### Scenario: An invalid timeout is rejected

- **WHEN** an SFTP secret is saved with `timeoutSeconds` of 0, above 3600, not an integer or not a number
- **THEN** the save is rejected naming `timeoutSeconds` and not its value

#### Scenario: The port defaults to 22

- **WHEN** an SFTP secret is saved without `port`
- **THEN** it is accepted and connections use port 22

#### Scenario: Write through a temporary name

- **WHEN** a file is written
- **THEN** the bytes are first stored under a temporary name in the target folder and the final name appears only after the rename

#### Scenario: Overwrite replaces atomically

- **WHEN** a file is written with `onConflict: 'overwrite'` over an existing target, on a server that advertises `posix-rename@openssh.com`
- **THEN** the temporary file is renamed over the target with `posix-rename@openssh.com` and no delete of the target is issued

#### Scenario: A lost race with fail

- **WHEN** a write with `onConflict: 'fail'` finds no target before the upload, but another writer creates it before the rename
- **THEN** the rename fails, the write rejects with `CONFLICT` / `TARGET_EXISTS`, the other writer's file is unchanged and the temporary file is deleted

#### Scenario: Overwrite on a server without posix-rename

- **WHEN** a file is written with `onConflict: 'overwrite'` over an existing target, on a server that does not advertise `posix-rename@openssh.com`
- **THEN** the target is renamed to a backup name, the temporary file is renamed to the target and the backup is deleted

#### Scenario: A failed swap keeps the previous file

- **WHEN** on a server without `posix-rename@openssh.com` the rename of the temporary file to the target fails after the target was moved to the backup name
- **THEN** the backup is renamed back to the target, the temporary file is deleted and the write fails as `TRANSPORT` / `WRITE_FAILED`

#### Scenario: The connection test on a server without posix-rename

- **WHEN** the connection test runs against a server that does not advertise `posix-rename@openssh.com` and accepts a plain rename
- **THEN** the probe is written with a plain rename and the test succeeds

#### Scenario: A path that escapes the root

- **WHEN** a write is requested with a relative path containing `..` segments that leave `basePath`
- **THEN** the write rejects as a caller error before any server is contacted, and nothing is written outside `basePath`

#### Scenario: An unsupported credential type

- **WHEN** an SFTP secret is saved with `credential.type` `PRIVATE_KEY`
- **THEN** the save is rejected naming `credential.type`

### Requirement: A file storage in use cannot be deleted

A consumer that references a file storage SHALL do so with a real foreign key that restricts deletion. Deleting a
file storage that is still referenced — one by id or several in one request — SHALL be rejected with a translated error
(HTTP 409) that says the file storage is in use, never with an untranslated server error, and SHALL leave every
file storage of the request in place. The error SHALL NOT name the referencing bounded context or record, since the
catalog does not know its consumers. A file storage nobody references SHALL be deleted normally. Implements the
file storage deletion rule declared in this change.

#### Scenario: Deleting a file storage a legal entity uses

- **WHEN** an administrator deletes a file storage referenced by a legal entity
- **THEN** the response is a 409 with the translated in-use error and the file storage still exists

#### Scenario: Deleting an unused file storage

- **WHEN** an administrator deletes a file storage no consumer references
- **THEN** the file storage is deleted

### Requirement: Secrets never leave the catalog's server-side calls

Neither a decrypted secret, any part of it, nor any host key or credential obtained from it SHALL appear in a log line,
an error message, an API response or any value an error carries, from the catalog's handlers, tests, adapter or port.

#### Scenario: A failed test echoes nothing

- **WHEN** a test or a write fails with rejected credentials
- **THEN** neither the response, the error nor any log line contains the password, the username or the host key

### Requirement: An unsaved secret can be tested without storing anything

The catalog SHALL offer a connection test that receives a provider and a plaintext secret instead of a file storage id,
so an administrator can test a secret before saving it. The secret SHALL first be validated with the same parser the
save uses (BR-TOOLS-FILE-STORAGE-001); an invalid secret SHALL be rejected exactly like an invalid save — a validation
error that names the offending field and contains no value of the secret — and the remote server SHALL NOT be
contacted. A valid secret SHALL be tested exactly like a stored one (a probe written through the path a real write uses,
never deleted), and the response SHALL have the same shape as the stored-secret test: success, or the failure code of
the writer port. The test SHALL NOT read, create or update any file storage, and SHALL NOT change any status: `VERIFIED`
and `CONNECTION_ERROR` keep coming only from the test of a stored secret (BR-TOOLS-FILE-STORAGE-002). Neither the
secret, any part of it, nor any host key or credential obtained from it SHALL appear in the response, an error or a log
line. Implements the new unsaved-secret test rule of `tools/file-storage` declared in this change.

#### Scenario: A working unsaved secret

- **WHEN** an unsaved SFTP secret whose server accepts it is tested
- **THEN** the response reports success, a probe file exists under the secret's root, and no file storage is created or changed

#### Scenario: Rejected unsaved credentials

- **WHEN** the server rejects the credential of an unsaved secret during the test
- **THEN** the response reports `INVALID_CREDENTIALS`, no status of any file storage changes, and neither the response nor any log line contains the password, the username or the host key

#### Scenario: A malformed unsaved secret

- **WHEN** an unsaved SFTP secret without `hostKeyFingerprint` is tested
- **THEN** the request is rejected with a validation error naming `hostKeyFingerprint` and no value of the secret, and the server is not contacted

#### Scenario: Testing while editing a verified file storage

- **WHEN** an unsaved secret is tested while a file storage with the same server is stored as `VERIFIED`
- **THEN** that file storage keeps its stored secret and stays `VERIFIED`, whatever the test answers

### Requirement: Testing an unsaved secret needs create or update permission

The unsaved-secret test SHALL be allowed to an account holding `tools.fileStorage.create` or `tools.fileStorage.update`
(either one suffices) and SHALL be refused to any other account. The stored-secret test keeps requiring
`tools.fileStorage.update`.

#### Scenario: An account that can only create

- **WHEN** an account holding `tools.fileStorage.create` but not `tools.fileStorage.update` tests an unsaved secret
- **THEN** the test runs

#### Scenario: An account that can only read

- **WHEN** an account holding only `tools.fileStorage.get` tests an unsaved secret
- **THEN** the request is refused as forbidden and nothing is tested

### Requirement: The detail screen tests the secret the administrator is about to save

The file storage detail screen SHALL show the test-connection button in create and edit mode, and SHALL NOT disable it
because the form has unsaved changes. When the secret field was edited and is not empty, the button SHALL test the
field's content together with the provider currently selected in the form, through the unsaved-secret test. When the
secret field was not edited, or is empty, in edit mode the button SHALL test the stored secret through the stored-secret
test (today's behaviour); in create mode with an empty secret field the button SHALL be disabled. After a stored-secret
test the screen SHALL show the resulting status; after an unsaved-secret test the shown status SHALL stay as it was. A
test SHALL NEVER discard the unsaved edits of the form. A save keeps leaving the file storage `CONFIGURED`; no test runs
automatically after a save.

#### Scenario: Testing in create mode

- **WHEN** an administrator creating a file storage picks `SFTP`, fills the secret field and presses the test button
- **THEN** the content of the secret field is tested without saving, and the result is shown

#### Scenario: Testing an edited secret

- **WHEN** an administrator editing a file storage replaces the secret field with a new secret and presses the test button
- **THEN** the new, unsaved secret is tested, the stored secret is untouched and the shown status does not change

#### Scenario: Testing the stored secret with other unsaved changes

- **WHEN** an administrator editing a file storage changes only its name and presses the test button
- **THEN** the stored secret is tested, the screen shows the resulting status, and the unsaved name is still in the form

#### Scenario: Nothing to test in create mode

- **WHEN** the secret field of a file storage being created is empty
- **THEN** the test button is disabled
