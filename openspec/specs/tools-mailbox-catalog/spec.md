# tools-mailbox-catalog Specification

## Purpose

A platform-wide catalog of mailboxes in the `tools` bounded context: each row is one address that can be read
(inbound), sent from (outbound) or both, with encrypted per-direction credentials, a connectivity test per direction,
and ports through which any other bounded context uses a mailbox by id without holding its connection.

## Requirements

### Requirement: A mailbox is one address with an inbound and an outbound direction

The catalog SHALL store one mailbox per e-mail address, with a name, the address, and two independent directions.
The inbound direction SHALL carry a provider from `MICROSOFT_365`, `IMAP` and `GOOGLE`, a secret and a status; the
outbound direction SHALL carry a provider from `SMTP`, `MICROSOFT_365` and `GOOGLE`, a secret and a status. Every
direction field SHALL be optional. A direction SHALL be configured exactly when its provider and its secret are both
present; whether a mailbox can receive, send or both SHALL be derived from that, with no separate capability flag.
The address SHALL be unique across the catalog. A provider value outside its direction's set SHALL be rejected with
a validation error. The catalog SHALL NOT be scoped by tenant.

#### Scenario: A receive-only mailbox

- **WHEN** a mailbox is saved with an inbound provider and secret and no outbound provider or secret
- **THEN** it is offered where an inbound mailbox is required and not where an outbound one is required

#### Scenario: The same address twice

- **WHEN** a second mailbox is created with an address already in the catalog
- **THEN** the creation is rejected and the first mailbox is unchanged

#### Scenario: A provider from the wrong direction

- **WHEN** a mailbox is saved with `SMTP` as inbound provider
- **THEN** the save is rejected with a validation error naming the inbound provider

### Requirement: Direction provider and secret change together

On create and on update, the catalog SHALL keep each direction coherent: a secret sent without a provider in the
resulting record SHALL be rejected; a provider that changes SHALL require a non-empty secret in the same request, and
otherwise SHALL be rejected; setting a direction's provider to null SHALL also clear that direction's secret and
status.

#### Scenario: Switching provider without a new secret

- **WHEN** an IMAP inbound mailbox is updated to `MICROSOFT_365` with an empty inbound secret
- **THEN** the update is rejected, and the stored provider, secret and status are unchanged

#### Scenario: Removing the outbound direction

- **WHEN** a mailbox with a configured outbound direction is updated with a null outbound provider
- **THEN** its outbound secret and outbound status are cleared and its inbound direction is unchanged

### Requirement: A secret is validated by its adapter's parser and stored encrypted

A direction's secret SHALL be a JSON document whose format belongs to the adapter of that direction's provider. On
create and update, a non-empty secret SHALL be validated with the same parser the adapter uses when it connects —
there SHALL NOT be a second, separate schema — and SHALL be rejected with a validation error that names the
offending field and never contains any value of the secret; a valid secret SHALL be encrypted before it is stored.
An empty secret on update SHALL leave the stored secret untouched. No read of the catalog SHALL return a secret,
in clear or encrypted, and no secret SHALL be usable in a filter or an order.

#### Scenario: A malformed IMAP secret names the field

- **WHEN** an IMAP inbound secret is saved with `port: 70000`
- **THEN** the save is rejected naming `port`, the message contains neither `70000` nor any other value of the secret, and nothing is stored

#### Scenario: A valid secret is stored encrypted

- **WHEN** a valid Microsoft 365 inbound secret is saved
- **THEN** the stored value is ciphertext, and reading the mailbox returns no inbound secret

#### Scenario: Editing the name keeps the secret

- **WHEN** a mailbox is updated with a new name and empty secrets
- **THEN** both stored secrets and both statuses are unchanged

#### Scenario: Filtering by a secret is refused

- **WHEN** a client queries mailboxes with a `where` on the inbound secret
- **THEN** the query is rejected

### Requirement: Each direction carries a status the server maintains

Each direction status SHALL be one of `CONFIGURED`, `VERIFIED` and `CONNECTION_ERROR`, or null while the direction is
not configured, and SHALL be written only by the server: a client payload that carries a status SHALL be rejected.
Saving a new non-empty secret for a direction SHALL set that direction to `CONFIGURED`; a successful test of a
direction SHALL set it to `VERIFIED`; a change of the mailbox address sets every direction that keeps a provider back to `CONFIGURED`, because the
provider authenticates or acts as that address, and SHALL be rejected, before anything is written, with
`tools.error.mailboxAddressChangeRequiresSecret` naming the direction when a `GOOGLE` or `MICROSOFT_365` direction
does not receive a new secret in the same request (their secret is a tenant-wide credential, so it never follows the
address to another mailbox); a failed test of a direction, or an inbound credentials failure reported
through the inbound port, SHALL set it to `CONNECTION_ERROR`. A transient failure (provider unavailable) of a test
SHALL also set `CONNECTION_ERROR`, because the test is the user's explicit check; a transient failure reported by a
consumer SHALL NOT be accepted by the port, which only reports rejected credentials.

#### Scenario: A new secret resets a failing direction

- **WHEN** an inbound direction in `CONNECTION_ERROR` is saved with a new valid secret
- **THEN** its inbound status becomes `CONFIGURED` and its outbound status is unchanged

#### Scenario: Changing the address resets the verified directions

- **WHEN** a mailbox with a `VERIFIED` `IMAP` inbound direction and a `VERIFIED` `SMTP` outbound direction is updated with a different address and no new secret
- **THEN** both stored secrets are kept and both statuses become `CONFIGURED`; a direction without a provider stays null, and an update that sends the same address changes no status

#### Scenario: Changing the address of a tenant-wide credential requires a new secret

- **WHEN** a mailbox with a `GOOGLE` or `MICROSOFT_365` direction is updated with a different address and no new secret for that direction
- **THEN** the update is rejected with `tools.error.mailboxAddressChangeRequiresSecret` naming the direction and nothing is written; the same update carrying a new valid secret for that direction is accepted and sets it to `CONFIGURED`

#### Scenario: The client cannot set the status

- **WHEN** a create or update payload includes `inboundStatus`
- **THEN** the request is rejected and nothing is written

#### Scenario: The list shows the worse direction

- **WHEN** a mailbox has inbound `VERIFIED` and outbound `CONNECTION_ERROR`
- **THEN** the catalog list shows it as failing, and its edit screen shows that the outbound direction fails

### Requirement: The secret template of each provider is served by the catalog

The catalog SHALL expose, for a provider and a direction, the JSON template of that adapter's secret: every field
the adapter's parser requires, with placeholder values chosen so that the unedited template does not pass the
parser and is therefore never stored. Choosing a provider in the form SHALL fill the secret field with that template; on edit the secret
field SHALL start empty and SHALL offer an action that reloads the template of the selected provider. A provider
outside the named direction's set SHALL be rejected.

#### Scenario: The template of a new mailbox

- **WHEN** a user creating a mailbox selects `IMAP` as inbound provider
- **THEN** the inbound secret field is filled with a JSON object with `host`, `port`, `secure`, `username` and `password`

#### Scenario: An unedited template is not stored

- **WHEN** the user saves the template exactly as it was loaded
- **THEN** the save is rejected naming a field that still holds its placeholder, and nothing is stored

#### Scenario: Reloading the template on edit

- **WHEN** a user edits a mailbox whose secret field is empty and asks to reload the template
- **THEN** the field is filled with the template of the currently selected provider

### Requirement: The inbound direction can be tested from the catalog

The catalog SHALL test a mailbox's inbound direction by connecting with its stored secret and resolving the `Inbox`
folder only, without listing, reading or moving any message, and SHALL record the outcome in the inbound status.
The response SHALL report success or the failure category, with no secret, token or provider text in it. A mailbox
without a configured inbound direction SHALL be rejected without connecting.

#### Scenario: A correct inbound configuration

- **WHEN** the inbound test runs against a mailbox whose provider accepts the secret
- **THEN** the response reports success and the inbound status becomes `VERIFIED`

#### Scenario: Rejected inbound credentials

- **WHEN** the provider rejects the stored inbound secret during the test
- **THEN** the response reports invalid credentials and the inbound status becomes `CONNECTION_ERROR`

#### Scenario: A secret that cannot be decrypted

- **WHEN** the stored inbound secret cannot be decrypted with the platform key
- **THEN** the response reports invalid credentials without contacting the provider, and the inbound status becomes `CONNECTION_ERROR`

### Requirement: The outbound direction is tested by sending a real e-mail

The catalog SHALL test a mailbox's outbound direction, for every outbound provider, by sending a real test e-mail
from the mailbox's address to a recipient the user types, and SHALL record the outcome in the outbound status, so
`VERIFIED` means the mailbox really sends. The recipient SHALL be a single valid e-mail address, otherwise the test
SHALL be rejected without sending. The response SHALL report success or a failure reason with no secret or token in
it. A mailbox without a configured outbound direction SHALL be rejected without sending.

#### Scenario: A test e-mail is delivered

- **WHEN** the outbound test runs with recipient `ops@example.com` and the provider accepts the message
- **THEN** one e-mail is sent from the mailbox address to `ops@example.com` and the outbound status becomes `VERIFIED`

#### Scenario: The provider refuses to send

- **WHEN** the provider rejects the outbound credentials during the test
- **THEN** the response reports the failure and the outbound status becomes `CONNECTION_ERROR`

#### Scenario: An invalid recipient

- **WHEN** the recipient is `not-an-address` or carries two addresses
- **THEN** the test is rejected, nothing is sent, and the outbound status is unchanged

### Requirement: Outbound sending fails visibly when the mailer is disabled

Every outbound send through the catalog — the outbound test and the outbound port — SHALL require the platform mailer
to be enabled. When it is disabled the send SHALL fail with an error that says the mailer is disabled, and SHALL NOT
be skipped, queued or reported as sent; an outbound test in that state SHALL NOT change the outbound status. The
platform SHALL still boot with the mailer disabled.

#### Scenario: Testing outbound with the mailer disabled

- **WHEN** the outbound test runs while the mailer is disabled
- **THEN** the response reports that the mailer is disabled, nothing is sent and the outbound status is unchanged

#### Scenario: A consumer sends with the mailer disabled

- **WHEN** a bounded context sends through the outbound port while the mailer is disabled
- **THEN** the call rejects with the mailer-disabled error

### Requirement: Other bounded contexts resolve an inbound mailbox by id

The `tools` bounded context SHALL publish an inbound port, in supplier territory and consumer-agnostic
(platform-capability variant, HR-BRIDGES-003), through which any bounded context resolves a mailbox by id into
either a ready connection (address, inbound provider and decrypted secret) with its inbound status, or a reason it
is not usable: inbound not configured, in `CONNECTION_ERROR`, or secret not decryptable. An id that is not in the
catalog SHALL NOT be a result a consumer can branch on: the port SHALL reject it with the mailbox-not-found error
(`tools.error.mailboxNotFound`), because a consumer reaches the port only with an id its own foreign key guarantees.
The consumer
SHALL then read the mailbox through the mailbox reading port with that connection. The consumer SHALL store no
connection data of its own and SHALL NOT log, persist or return the secret it receives.

#### Scenario: A verified mailbox resolves to a connection

- **WHEN** a consumer resolves a mailbox whose inbound direction is `VERIFIED`
- **THEN** it receives the address, the inbound provider, the decrypted secret and the status `VERIFIED`

#### Scenario: A failing mailbox is not handed out

- **WHEN** a consumer resolves a mailbox whose inbound status is `CONNECTION_ERROR`
- **THEN** it receives the `CONNECTION_ERROR` reason and no secret

#### Scenario: An outbound-only mailbox

- **WHEN** a consumer resolves a mailbox with no inbound provider
- **THEN** it receives the not-configured reason and no secret

#### Scenario: An unknown id is an error, not a reason

- **WHEN** a consumer resolves an id that is not in the catalog
- **THEN** the call rejects with the mailbox-not-found error

### Requirement: A mailbox in use cannot be deleted

A consumer that references a mailbox SHALL do so with a real foreign key that restricts deletion. Deleting a mailbox
that is still referenced — one by id or several in one request — SHALL be rejected with the translated error
`tools.error.mailboxInUse` (HTTP 409), never with an untranslated server error, and SHALL leave every mailbox of the
request in place. The error SHALL say the mailbox is in use and SHALL NOT name the referencing bounded context or
record, since the catalog does not know its consumers. A mailbox nobody references SHALL be deleted normally.

#### Scenario: Deleting a mailbox a legal entity uses

- **WHEN** an administrator deletes a mailbox referenced by a legal entity
- **THEN** the response is a 409 with `tools.error.mailboxInUse`, translated in the request language, and the mailbox still exists

#### Scenario: Deleting an unused mailbox

- **WHEN** an administrator deletes a mailbox no consumer references
- **THEN** the mailbox is deleted

### Requirement: A consumer reports rejected inbound credentials to the mailbox

The inbound port SHALL let a consumer report that the provider rejected a mailbox's inbound credentials. The report
SHALL set the inbound status to `CONNECTION_ERROR` and SHALL answer whether this report made the transition, so
that, among concurrent reports from several consumers or processes, exactly one is told it made it.

#### Scenario: The first report transitions

- **WHEN** a consumer reports rejected credentials for a mailbox in `VERIFIED`
- **THEN** the inbound status becomes `CONNECTION_ERROR` and the report answers that it made the transition

#### Scenario: A repeated report

- **WHEN** a second consumer reports the same mailbox after the first report
- **THEN** the status stays `CONNECTION_ERROR` and the report answers that it did not make the transition

### Requirement: Other bounded contexts send through a mailbox without seeing its secret

The `tools` bounded context SHALL publish an outbound port that sends one e-mail through a mailbox identified by id,
with recipients, subject, an HTML body, a text body or both (at least one of the two, checked by the type), and
optional file attachments. The sender address SHALL always be
the mailbox's own address; the caller SHALL NOT choose another. The secret SHALL never leave `tools`: the port SHALL
build the provider transport itself and reuse it across sends of the same mailbox within a process, and a send after
the mailbox's outbound secret or provider changed SHALL use the new credentials, in every process. An id not in the catalog SHALL be rejected with the mailbox-not-found
error, and a mailbox with no configured outbound direction SHALL be rejected, both without sending.

#### Scenario: A consumer sends with an attachment

- **WHEN** a consumer sends an e-mail with a PDF attachment through an outbound mailbox
- **THEN** the e-mail is delivered from the mailbox address with the PDF attached, and the consumer never received any credential

#### Scenario: A consumer sends a text-only e-mail

- **WHEN** a consumer sends an e-mail with a text body and no HTML body through an outbound mailbox
- **THEN** the e-mail is delivered from the mailbox address with that text body

#### Scenario: A mail without any body does not compile

- **WHEN** a consumer composes a mail for the port with neither an HTML body nor a text body
- **THEN** the build fails type checking

#### Scenario: Credentials changed after the first send

- **WHEN** a mailbox has sent once in a process and its outbound secret is then replaced
- **THEN** the next send in that process uses the new secret

#### Scenario: A receive-only mailbox cannot send

- **WHEN** a consumer sends through a mailbox with no outbound provider
- **THEN** the call rejects and nothing is sent

### Requirement: Secrets never leave the catalog's server-side calls

Neither a decrypted secret, any part of it, nor any token obtained with it SHALL appear in a log line, an error
message, an API response or any value an error carries, from the catalog's handlers, tests or ports. Implements the
new catalog secret rule declared in this change (successor of BR-BPP-LEGAL-ENTITY-002).

#### Scenario: A failed test echoes nothing

- **WHEN** an inbound or outbound test fails with rejected credentials
- **THEN** neither the response nor any log line contains the password, the client secret, the private key or a token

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

### Requirement: An outbound send failure reaches the caller as a category only

A failed send through a mailbox, by the port or by an outbound test, SHALL reject with the mailbox error and never
with provider text or a cause (BR-TOOLS-MAILBOX-001). A port error raised by the provider transport SHALL keep its
own category, whether or not the platform mailer wrapped it. A library error SHALL map to invalid credentials when the
provider refused the credentials and to provider unavailable for any other failure.

#### Scenario: An SMTP server refuses the login

- **WHEN** an SMTP mailbox sends and the server answers the login with an authentication failure
- **THEN** the send rejects with invalid credentials, and the error message contains neither the server reply nor any part of the secret

#### Scenario: A Microsoft 365 client secret is refused

- **WHEN** a Microsoft 365 mailbox sends and the identity provider refuses its client secret
- **THEN** the send rejects with invalid credentials, not provider unavailable, and the outbound test reports `INVALID_CREDENTIALS`

#### Scenario: The provider cannot be reached

- **WHEN** the send fails because the connection to the provider is refused or times out
- **THEN** the send rejects with provider unavailable and carries no provider text

#### Scenario: A provider transport raises its own category

- **WHEN** a Microsoft 365 mailbox sends and Graph answers that the mailbox cannot be reached
- **THEN** the send rejects with that same mailbox-unreachable category, not provider unavailable, with no provider text
