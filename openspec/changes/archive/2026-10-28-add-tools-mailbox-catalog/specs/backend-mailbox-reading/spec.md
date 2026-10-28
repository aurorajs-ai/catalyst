## MODIFIED Requirements

### Requirement: The mailbox reading port receives the provider with each connection and knows no consumer

The platform SHALL expose a single abstract mailbox reading port that every consumer depends on. The port SHALL
receive the connection on every call — a mailbox address, the mail provider the mailbox is read with, and an
opaque secret string whose internal format belongs to that provider's adapter — and SHALL NOT know which business
entity owns the mailbox. The provider SHALL be one of a closed set of names the port declares: `MICROSOFT_365`,
`IMAP` and `GOOGLE`. Complying with HR-PORTS-001, the port lives in the framework layer and imports nothing from any
bounded context. The port's four operations SHALL NOT change when a provider is added.

#### Scenario: A consumer names the provider from the port's set and no adapter

- **WHEN** a bounded context needs to read a mailbox
- **THEN** it injects the port and passes the address, a provider name taken from the port's provider set, and the secret it holds, with no adapter, mail library, protocol or HTTP type appearing in its imports or types

#### Scenario: Two mailboxes are read through the same port instance

- **WHEN** a consumer reads mailbox A and then mailbox B with different secrets through the same injected port
- **THEN** each call is authenticated with the secret passed in that call, and nothing from the connection of A is used for B

#### Scenario: A Google mailbox is read through the same port

- **WHEN** a consumer passes a connection whose provider is `GOOGLE`
- **THEN** it uses the same four operations as for any other provider, with no Google-specific type in its imports

### Requirement: Secrets never leave the call that received them

Neither the secret, any part of it, nor any access token obtained with it SHALL appear in a log line, in an error
message, or in any value an error carries. Implements the read-side guarantee of the `tools/mailbox` secret rule
declared by change `add-tools-mailbox-catalog` (successor of BR-BPP-LEGAL-ENTITY-002) for every consumer that
decrypts a catalog mailbox's inbound secret.

#### Scenario: A rejected secret is reported without echoing it

- **WHEN** the identity provider rejects a client secret
- **THEN** the error carries the invalid-credentials category and a message in which neither the secret nor any token appears

#### Scenario: A rejected Google service account is reported without echoing it

- **WHEN** Google refuses to mint a token for a service account
- **THEN** the error carries the invalid-credentials category and a message in which neither the private key nor any token appears

### Requirement: Adapter and library types are unreachable through the port's public surface

The port's public surface SHALL NOT export, name or re-export any adapter, nor any type of a mail library or
protocol, except the platform mailer's own `TransportType` (from `@nestjs-modules/mailer`), which the outbound
descriptor's `createTransport` returns; it MAY name the providers through its provider sets. Its public barrel SHALL export exactly the port, the
error type, the error category set, the inbox folder name, the inbound provider set, the inbound secret descriptor
type, the abstract catalog-providers lookup, and — for the outbound side — the outbound provider set, the outbound connection type and the outbound
descriptor type. Each adapter, inbound or outbound, SHALL be reachable only through its own sub-barrel, imported by
the composition point and the adapter's own tests (HR-BARRELS-005), and an adapter's sub-barrel SHALL export only
its adapter and its descriptor, never a type of the library it uses. A test SHALL guard the property and SHALL be
observed to fail when an adapter is re-exported from the port's surface.

#### Scenario: Importing the port exposes the provider set and no adapter

- **WHEN** the port's public barrel is imported
- **THEN** it exports exactly the listed port, error, folder, provider-set, connection, descriptor and catalog-providers symbols, and no adapter

#### Scenario: The port's sources reach no adapter and no library

- **WHEN** the port's own non-test source files are inspected
- **THEN** none of them imports an adapter submodule, the IMAP library, the SMTP library or an HTTP or Graph type, even though they name the providers; the only mail-related type they import is the platform mailer's `TransportType`

#### Scenario: No IMAP library type leaves the IMAP adapter

- **WHEN** the IMAP adapter's sub-barrel is imported
- **THEN** it exports only the IMAP adapter and its descriptor, and no exported signature of it names a type of the IMAP library

#### Scenario: The isolation guard is proven to be able to fail

- **WHEN** the guard is extended
- **THEN** a re-export of the IMAP adapter is temporarily added to the port's barrel, the guard is observed to fail, and the re-export is reverted

### Requirement: The IMAP adapter never writes its connection to the logs

The IMAP adapter SHALL disable the IMAP library's own logging, so no command, response, credential, access token or
server detail of the connection is written to any log, for the `IMAP` and the `GOOGLE` providers alike. Implements
the read-side guarantee of the `tools/mailbox` secret rule declared by change `add-tools-mailbox-catalog` for IMAP
and Google credentials.

#### Scenario: A failed login logs nothing

- **WHEN** a login fails and the call rejects
- **THEN** no log line was written by the IMAP library, and neither the password nor the username appears in any log line or in the error

#### Scenario: A Google login logs no token

- **WHEN** a Google mailbox is read
- **THEN** no log line contains the access token or the private key

## ADDED Requirements

### Requirement: Each inbound adapter publishes its secret parser and template

Every inbound provider SHALL publish one descriptor holding the parser of its secret — the same function its adapter
uses at connect time — and the JSON template of that secret, whose unedited placeholders do not pass the parser. A
single composition point SHALL gather the inbound descriptors in a record that covers every inbound provider, so
declaring a provider without a descriptor fails type checking. The abstract reading port SHALL NOT change for this.

#### Scenario: Validating a secret before saving it

- **WHEN** a caller validates an IMAP secret through the IMAP descriptor
- **THEN** it gets the same result, and the same field-naming error, that a connection attempt with that secret would produce before opening a network connection

#### Scenario: An inbound provider without a descriptor does not compile

- **WHEN** a provider is added to the inbound provider set without a registered descriptor
- **THEN** the build fails type checking the composition point's record of descriptors

### Requirement: The Google adapter reads Gmail over IMAP with a service-account token

The `GOOGLE` provider SHALL read a Gmail mailbox through IMAP over implicit TLS to Gmail's IMAP host, with a verified
certificate, authenticating with XOAUTH2 as the mailbox address — with the same listing, attachment, move, folder and
error behaviour as the IMAP adapter, Gmail labels acting as folders. Its secret SHALL be a JSON object with
`clientEmail` (an e-mail address) and `privateKey` (a PEM private key); anything else SHALL reject with the
invalid-credentials category, naming the field and never its value, before any network connection. The access token
SHALL be obtained by signing a service-account assertion for the mailbox address with the Gmail scope and exchanging
it at Google's OAuth2 token endpoint, over HTTPS to that host only; it SHALL be reused for the same service account,
key and address until shortly before it expires. A token request Google refuses SHALL reject with the
invalid-credentials category; a network failure or a 5xx answer SHALL reject with the provider-unavailable category.
No Google SDK SHALL be added.

#### Scenario: A delegated service account reads the inbox

- **WHEN** a Google mailbox whose service account is delegated for its address lists `Inbox`
- **THEN** the pending messages of the Gmail inbox are listed, oldest first, with attachment metadata only

#### Scenario: A token is reused

- **WHEN** two calls for the same service account, key and address run while the first token is valid
- **THEN** only one token request is sent

#### Scenario: Google refuses the assertion

- **WHEN** the token endpoint refuses the signed assertion
- **THEN** the call rejects with the invalid-credentials category and no IMAP connection is opened

#### Scenario: A malformed Google secret

- **WHEN** the secret lacks `privateKey`
- **THEN** the call rejects with the invalid-credentials category naming `privateKey`, and no request is sent
