## ADDED Requirements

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
