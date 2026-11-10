## ADDED Requirements

### Requirement: An unsaved inbound secret can be tested without storing anything

The catalog SHALL offer an inbound connection test that receives an inbound provider, a plaintext secret and an address
instead of a mailbox id, so an administrator can test an inbound secret before saving it. The address SHALL be a single
valid e-mail address, otherwise the test SHALL be rejected without connecting. The secret SHALL first be validated with
the same inbound parser the save uses (BR-TOOLS-MAILBOX-001); an invalid secret SHALL be rejected exactly like an invalid
save — a validation error that names the offending field and contains no value of the secret — and the provider SHALL
NOT be contacted. A valid secret SHALL be tested exactly like a stored one (resolving the `Inbox` folder only, without
listing, reading or moving any message), and the response SHALL have the same shape as the stored-secret inbound test.
The test SHALL NOT read, create or update any mailbox and SHALL NOT change any status: `VERIFIED` and
`CONNECTION_ERROR` keep coming only from the test of a stored secret (BR-TOOLS-MAILBOX-002). Neither the secret, any
part of it, nor any token obtained with it SHALL appear in the response, an error or a log line. Implements the new
unsaved-secret test rule of `tools/mailbox` declared in this change.

#### Scenario: A working unsaved inbound secret

- **WHEN** an unsaved IMAP secret that the server accepts is tested for `invoices@acme.example`
- **THEN** the response reports success and no mailbox is created or changed

#### Scenario: Rejected unsaved inbound credentials

- **WHEN** the provider rejects an unsaved inbound secret during the test
- **THEN** the response reports invalid credentials, no inbound status changes, and neither the response nor any log line contains the password, the client secret, the private key or a token

#### Scenario: A malformed unsaved inbound secret

- **WHEN** an unsaved IMAP secret without `host` is tested
- **THEN** the request is rejected with a validation error naming `host` and no value of the secret, and the provider is not contacted

#### Scenario: An invalid address

- **WHEN** an unsaved inbound secret is tested with the address `not-an-address`
- **THEN** the request is rejected and the provider is not contacted

### Requirement: An unsaved outbound secret is tested by sending a real e-mail without storing anything

The catalog SHALL offer an outbound connection test that receives an outbound provider, a plaintext secret, an address
and a recipient instead of a mailbox id, and SHALL send a real test e-mail from that address to that recipient. The
address and the recipient SHALL each be a single valid e-mail address, otherwise the test SHALL be rejected without
sending. The secret SHALL first be validated with the same outbound parser the save uses (BR-TOOLS-MAILBOX-001); an
invalid secret SHALL be rejected like an invalid save, naming the field and no value, without sending. The send SHALL
use a connection built for this test only and discarded after it: it SHALL NOT reuse, replace or alter the connection
the platform keeps for any stored mailbox. When the platform mailer is disabled the response SHALL report that the
mailer is disabled and nothing SHALL be sent. The response SHALL have the same shape as the stored-secret outbound test.
The test SHALL NOT read, create or update any mailbox and SHALL NOT change any status. Neither the secret, any part of
it, nor any token obtained with it SHALL appear in the response, an error or a log line.

#### Scenario: A test e-mail is delivered with an unsaved secret

- **WHEN** an unsaved SMTP secret is tested for `invoices@acme.example` with recipient `ops@example.com` and the provider accepts the message
- **THEN** one e-mail is sent from `invoices@acme.example` to `ops@example.com`, the response reports success and no mailbox is created or changed

#### Scenario: The stored mailbox keeps its own connection

- **WHEN** an unsaved outbound secret is tested for the address of a stored mailbox whose outbound direction is `VERIFIED`
- **THEN** a later send through that stored mailbox still uses its stored secret, and its outbound status stays `VERIFIED`

#### Scenario: The provider refuses the unsaved credentials

- **WHEN** the provider rejects an unsaved outbound secret during the test
- **THEN** the response reports the failure and no outbound status changes

#### Scenario: The mailer is disabled

- **WHEN** an unsaved outbound secret is tested while the platform mailer is disabled
- **THEN** the response reports that the mailer is disabled and nothing is sent

#### Scenario: An invalid recipient

- **WHEN** the recipient is `not-an-address` or carries two addresses
- **THEN** the test is rejected and nothing is sent

### Requirement: Testing an unsaved mailbox secret needs create or update permission

The unsaved inbound and outbound tests SHALL be allowed to an account holding `tools.mailbox.create` or
`tools.mailbox.update` (either one suffices) and SHALL be refused to any other account. The stored-secret tests keep
requiring `tools.mailbox.update`.

#### Scenario: An account that can only create

- **WHEN** an account holding `tools.mailbox.create` but not `tools.mailbox.update` tests an unsaved inbound secret
- **THEN** the test runs

#### Scenario: An account that can only read

- **WHEN** an account holding only `tools.mailbox.get` tests an unsaved outbound secret
- **THEN** the request is refused as forbidden and nothing is sent

### Requirement: The detail screen tests the secrets the administrator is about to save

The mailbox detail screen SHALL show the inbound and outbound test buttons in create and edit mode, and SHALL NOT
disable them because the form has unsaved changes. Each button SHALL decide on its own direction: when that direction's
secret field was edited and is not empty, the button SHALL test the field's content, with the provider selected for that
direction and the address currently in the form, through the unsaved-secret test; when that secret field was not edited,
or is empty, in edit mode the button SHALL test the stored direction through the stored-secret test (today's
behaviour). A button SHALL be disabled when its direction has no provider selected, and in create mode when its secret
field is empty. The outbound button SHALL keep asking for the recipient before testing. After a stored-secret test the
screen SHALL show the resulting status; after an unsaved-secret test the shown statuses SHALL stay as they were. A test
SHALL NEVER discard the unsaved edits of the form. A save keeps leaving each saved direction `CONFIGURED`; no test runs
automatically after a save.

#### Scenario: Testing inbound in create mode

- **WHEN** an administrator creating a mailbox types its address, picks `IMAP` for inbound, fills the inbound secret and presses the inbound test button
- **THEN** the content of the inbound secret field is tested for the typed address without saving, and the result is shown

#### Scenario: Testing an edited outbound secret

- **WHEN** an administrator editing a mailbox replaces the outbound secret, presses the outbound test button and enters a recipient
- **THEN** a test e-mail is sent with the unsaved outbound secret, the stored secret is untouched and the shown outbound status does not change

#### Scenario: Each direction decides on its own

- **WHEN** an administrator editing a mailbox replaces only the outbound secret and presses the inbound test button
- **THEN** the stored inbound direction is tested and the screen shows the resulting inbound status

#### Scenario: Testing the stored secret with other unsaved changes

- **WHEN** an administrator editing a mailbox changes only its sender name and presses the inbound test button
- **THEN** the stored inbound direction is tested, the screen shows the resulting status, and the unsaved sender name is still in the form
