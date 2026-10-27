## Purpose

Defines the platform's provider-neutral ability to read a mailbox — list its pending messages with attachment
metadata, fetch an attachment's content, move a message once processed, and test the connection — together with
the dispatcher that routes each call to the adapter of the connection's provider, the isolation that keeps adapter
and library types inside their adapters, and the behaviour of the Microsoft 365 and IMAP adapters.

## Requirements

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

### Requirement: A pending message is one that is still in the source folder

The port SHALL list every message of a source folder named by the caller, oldest received first, following the
provider's paging until the folder is exhausted. A message is pending while it remains in that folder; the port
SHALL NOT use the read/unread flag to decide, nor change it. Each listed message SHALL carry the provider's own
message reference, its RFC 5322 `Message-ID`, subject, sender address, received instant, and the metadata of
its attachments.

#### Scenario: A message read by a human is still listed

- **WHEN** a person opens a message of the source folder in a mail client, marking it as read, and the folder is listed
- **THEN** the message is still returned, because only its folder decides whether it is pending

#### Scenario: A folder larger than one provider page is listed in full

- **WHEN** the source folder holds more messages than the provider returns in one page
- **THEN** the listing contains every message of the folder, oldest received first, with no duplicate

#### Scenario: Every message carries its stable identity

- **WHEN** a message is listed
- **THEN** it carries its RFC 5322 `Message-ID`, which stays the same after the message is moved to another folder, besides the provider reference

### Requirement: The listing carries attachment metadata only, and only file attachments

The listing SHALL describe each attachment by name, content type, size in bytes, whether it is inline, and an
attachment reference — never by its content. Only file attachments SHALL be listed; an attached mail item or a
link to a cloud file SHALL be omitted from the message's attachments, and the message itself SHALL still be
listed.

#### Scenario: Listing a heavy message does not download its attachments

- **WHEN** a message with several large attachments is listed
- **THEN** the result carries their metadata, and no attachment content is transferred until it is requested

#### Scenario: A forwarded mail item and a cloud link are skipped

- **WHEN** a message carries one file attachment, one attached mail item and one cloud-file link
- **THEN** the message is listed with exactly one attachment: the file attachment

#### Scenario: An inline image is distinguishable from an attached file

- **WHEN** a message carries an image embedded in its body and an attached PDF
- **THEN** both are listed as file attachments, the image marked inline and the PDF not, so the consumer decides which to ingest

### Requirement: Attachment content is fetched on demand, one attachment at a time

The port SHALL return the binary content of one attachment, identified by its message reference and attachment
reference, as a buffer holding the content exactly as the provider serves it. The listed `size` is the
provider-reported size, useful to refuse an attachment before downloading it; the buffer length is not
guaranteed to equal it.

#### Scenario: One attachment is fetched

- **WHEN** a consumer requests the content of one listed attachment
- **THEN** it receives exactly that attachment's bytes, and no other attachment of the message is transferred

### Requirement: A processed message is moved to a folder named by the caller

The port SHALL move a message, identified by its provider reference, to a destination folder named by the
caller. Folders SHALL be addressed by a path of display names separated by `/`, where a first segment `Inbox`
(case-insensitive) denotes the mailbox's inbox whatever its localized display name. The move SHALL NOT change the
message's `Message-ID`.

#### Scenario: A message leaves the pending set after being moved

- **WHEN** a pending message is moved to the processed folder and the source folder is listed again
- **THEN** the message is no longer listed, and listing the processed folder returns it with the same `Message-ID`

#### Scenario: A nested folder is addressed by path

- **WHEN** the caller names `Inbox/Processed` as destination in a mailbox whose inbox is displayed as `Bandeja de entrada`
- **THEN** the message is moved into the `Processed` folder under the inbox

### Requirement: The connection can be tested without touching any message

The port SHALL test a connection by authenticating, reaching the mailbox, and resolving every folder the caller
names, without listing, reading or moving any message. A successful test SHALL resolve with no value; a failed
one SHALL reject with the neutral error that names the cause.

#### Scenario: A correct configuration passes

- **WHEN** the address, secret and folders are all valid and the provider grants access
- **THEN** the test resolves

#### Scenario: A missing processed folder is reported before ingestion starts

- **WHEN** the caller tests the connection naming a processed folder that does not exist
- **THEN** the test rejects with the folder-not-found error

### Requirement: Failures surface as neutral port errors

Every failure of the port SHALL reject with a single port-level error type carrying one category: invalid
credentials (the secret cannot be parsed or the identity provider rejects it), mailbox unreachable (the address
is malformed, the mailbox does not exist, or the credentials grant no access to it), folder not found, message
not found (the message or attachment reference no longer exists), provider unavailable (network failure,
timeout, or throttling/server errors that outlast the retries), and unexpected response. No provider, HTTP or
transport type SHALL be exposed by the error.

#### Scenario: A consumer tells a configuration problem from a transient one

- **WHEN** one mailbox fails with invalid credentials and another with provider unavailable
- **THEN** the consumer distinguishes them by category alone, so it can flag the first as an incomplete configuration and retry the second later

#### Scenario: A message moved by a person between listing and processing

- **WHEN** a listed message is moved out of the source folder by a person before the consumer fetches its attachment
- **THEN** the fetch rejects with the message-not-found category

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

### Requirement: The port is bound to a per-mailbox dispatcher, and binding it is a code decision

The project SHALL bind the port, at a single composition point and with a fixed binding, to a dispatcher that
forwards every call unchanged to the adapter registered for the provider named by that call's connection, and
returns or rejects with exactly what that adapter returns or rejects with. The registration SHALL cover every
provider of the port's provider set, so that declaring a provider without an adapter fails type checking. The
choice of adapter SHALL depend only on the connection's provider: it SHALL NOT be read from an environment
variable or any other runtime switch. Only the composition point SHALL know the adapters; consumers know only
the port.

#### Scenario: A Microsoft 365 mailbox reaches the Microsoft 365 adapter

- **WHEN** a consumer calls the port with a connection whose provider is `MICROSOFT_365`
- **THEN** the call is served by the Microsoft 365 adapter, and the IMAP adapter is not called

#### Scenario: An IMAP mailbox reaches the IMAP adapter

- **WHEN** a consumer calls the port with a connection whose provider is `IMAP`
- **THEN** the call is served by the IMAP adapter, and the Microsoft 365 adapter is not called

#### Scenario: Mailboxes of different providers are read through one injected port

- **WHEN** a consumer reads an IMAP mailbox and then a Microsoft 365 mailbox through the same injected port
- **THEN** each call is routed by its own connection's provider, with no reconfiguration and no restart

#### Scenario: An adapter failure reaches the consumer unchanged

- **WHEN** the routed adapter rejects with a port error of some category
- **THEN** the consumer receives that same error with the same category and message

#### Scenario: A provider without an adapter does not compile

- **WHEN** a provider name is added to the port's provider set and no adapter is registered for it at the composition point
- **THEN** the build fails type checking the dispatcher's `Record<MailboxProvider, …>` of adapters

#### Scenario: Every adapter is visible in one place

- **WHEN** a reader asks which mail providers this deployment can read with
- **THEN** the composition folder `@config/mailbox` (module + dispatcher) is the only place that names the adapters, with no environment read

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

### Requirement: The Microsoft 365 adapter authenticates app-only with the secret it receives

The Microsoft 365 adapter SHALL read from the opaque secret a JSON object with a tenant identifier, a client
identifier and a client secret, and SHALL obtain an access token with the OAuth2 client-credentials grant. It
SHALL validate the tenant (a GUID or a domain name), the client identifier (a GUID) and the mailbox address
(a single e-mail address) before building any request, and SHALL reject anything else with the invalid
credentials or mailbox unreachable category without sending a request. It SHALL reuse a token for the same
tenant, client and secret until shortly before it expires. It SHALL send requests only over HTTPS and only to
the Microsoft identity platform host and the Microsoft Graph host.

#### Scenario: A malformed secret fails before any network call

- **WHEN** the secret is not JSON, or lacks one of the three fields, or its tenant is neither a GUID nor a domain name
- **THEN** the call rejects with the invalid-credentials category and no request is sent

#### Scenario: An address crafted to alter the request path is refused

- **WHEN** the mailbox address contains a path separator, a query or fragment marker, or is not a single e-mail address
- **THEN** the call rejects with the mailbox-unreachable category and no request is sent

#### Scenario: A token is reused across calls

- **WHEN** two calls for the same tenant, client and secret run while the first token is still valid
- **THEN** only one token request is sent

#### Scenario: A different secret for the same client does not reuse a token

- **WHEN** a call uses the same tenant and client as a cached token but a different client secret
- **THEN** a new token request is sent with that secret, so a wrong secret is never validated by another mailbox's token

### Requirement: The Microsoft 365 adapter retries throttling within a bound

When the provider answers 429, 503 or 504, or the request fails on the network or by timeout, the adapter SHALL wait
the time its `Retry-After` header states (or a bounded backoff when absent) and retry, up to a fixed number of
attempts; after the last attempt it SHALL reject with the provider-unavailable category. Retries SHALL be
method-aware: a GET, or a request the caller declares idempotent (the token request), uses that full policy; any
other POST (the message move) SHALL be retried only on 429, because a request lost to a timeout, 503, 504 or network
error may have run and its repeat would fail. Every request SHALL be bounded by a timeout.

#### Scenario: A throttled request succeeds on retry

- **WHEN** the provider answers 429 with `Retry-After: 2` and then succeeds
- **THEN** the adapter waits two seconds, retries once and returns the result

#### Scenario: Persistent throttling gives up

- **WHEN** the provider answers 503 on every attempt
- **THEN** the adapter stops after the fixed number of attempts and rejects with the provider-unavailable category

#### Scenario: A move answered 503 is not repeated

- **WHEN** the provider answers 503 to a message move
- **THEN** the adapter sends it once and rejects with the provider-unavailable category

### Requirement: The IMAP adapter validates its credentials before connecting

The IMAP adapter SHALL read from the opaque secret a JSON object with `host` (a host name or an IP address),
`port` (an integer from 1 to 65535), `secure` (a boolean), `username` and `password` (non-empty strings). A secret
that is not JSON, lacks one of these fields, or carries one with an invalid value SHALL reject with the
invalid-credentials category without opening any network connection. The error message SHALL name the offending
field and SHALL NOT contain its value nor any other value of the secret. A login the server refuses SHALL also
reject with the invalid-credentials category. The login SHALL use `username`; the mailbox address SHALL identify
the mailbox in error messages only, and an address that is not a single e-mail address SHALL reject with the
mailbox-unreachable category without opening any network connection.

#### Scenario: A malformed mailbox address fails before connecting

- **WHEN** the mailbox address is not a single e-mail address, or contains whitespace or a line break
- **THEN** the call rejects with the mailbox-unreachable category and no connection is opened; the login still uses `username`, never the address

#### Scenario: A secret that is not JSON fails before connecting

- **WHEN** the secret is not valid JSON
- **THEN** the call rejects with the invalid-credentials category and no connection is opened

#### Scenario: A missing field is named, never its neighbours' values

- **WHEN** the secret lacks `password`
- **THEN** the call rejects with the invalid-credentials category, its message names `password`, it contains neither the host nor the username, and no connection is opened

#### Scenario: An invalid field is named without echoing its value

- **WHEN** the secret carries `port: 70000`, or `secure: "yes"`, or a host containing a space
- **THEN** the call rejects with the invalid-credentials category, its message names that field, it does not contain the invalid value, and no connection is opened

#### Scenario: The server refuses the login

- **WHEN** the secret is well formed and the server rejects the username or password
- **THEN** the call rejects with the invalid-credentials category, and its message contains neither the username nor the password

### Requirement: The IMAP adapter only talks over verified TLS

The IMAP adapter SHALL protect every connection with TLS: when `secure` is true it SHALL use implicit TLS from the
first byte; when `secure` is false it SHALL upgrade with STARTTLS before authenticating and SHALL fail when the
server does not offer STARTTLS. It SHALL always verify the server certificate against the trusted authorities and
the host name. It SHALL NOT send credentials over an unencrypted connection, and plaintext IMAP SHALL NOT be
offered as an option. A TLS failure SHALL reject with the mailbox-unreachable category, because it is a
configuration problem a retry does not fix.

#### Scenario: Implicit TLS is used when secure is true

- **WHEN** the secret has `secure: true`
- **THEN** the connection is encrypted before any IMAP command is sent

#### Scenario: A server without STARTTLS is refused

- **WHEN** the secret has `secure: false` and the server does not advertise STARTTLS
- **THEN** the call rejects with the mailbox-unreachable category and the credentials are never sent

#### Scenario: An untrusted certificate is refused

- **WHEN** the server presents a self-signed, expired or host-mismatched certificate
- **THEN** the call rejects with the mailbox-unreachable category and the credentials are never sent

### Requirement: The IMAP adapter lists messages without downloading their content

The IMAP adapter SHALL list every message of the source folder, oldest received first, from the server's message
structure and envelope only, without downloading any message body or attachment content and without setting the
message's seen flag. A file attachment SHALL be any MIME leaf part that carries a file name; it SHALL be marked
inline when its disposition is inline. An attached mail item (a `message/rfc822` part) SHALL be omitted from the
message's attachments, and the message itself SHALL still be listed. Each message SHALL carry its RFC 5322
`Message-ID`, subject, sender address, received instant and attachment metadata.

#### Scenario: Listing does not transfer content

- **WHEN** a folder holding a message with a large PDF attachment is listed
- **THEN** the result carries the attachment's name, content type, size and reference, and no body or attachment content was fetched

#### Scenario: Listing leaves the seen flag alone

- **WHEN** an unseen message is listed
- **THEN** it is still unseen on the server afterwards

#### Scenario: An attached mail item is skipped

- **WHEN** a message carries one PDF attachment and one attached `message/rfc822` mail
- **THEN** the message is listed with exactly one attachment: the PDF

#### Scenario: Messages come oldest first

- **WHEN** the folder holds three messages received at different instants
- **THEN** they are listed in ascending order of their received instant

### Requirement: The IMAP adapter fetches one attachment part on demand

The IMAP adapter SHALL return the content of exactly the attachment part named by the attachment reference,
decoded from its transfer encoding, without fetching any other part of the message and without setting the
message's seen flag.

#### Scenario: One part is fetched and decoded

- **WHEN** a consumer requests a base64-encoded PDF attachment of a message that also carries an image
- **THEN** it receives the PDF's decoded bytes, only that part was transferred, and the message is still unseen

### Requirement: An IMAP message reference is valid only while the message stays in its folder

The IMAP message reference SHALL identify the message by its folder, the folder's UIDVALIDITY and the message
UID, so that attachment fetch and move work without the caller naming the folder. A reference SHALL reject with
the message-not-found category when the folder's current UIDVALIDITY differs from the one it carries, when no
message with that UID remains in the folder, or when the reference was not produced by this adapter.

#### Scenario: A reference works while the message stays put

- **WHEN** a listed message is fetched and then moved using the reference from the listing
- **THEN** both calls succeed without the caller naming the source folder

#### Scenario: A rebuilt folder invalidates old references

- **WHEN** the server has reset the folder's UIDVALIDITY since the message was listed
- **THEN** fetching an attachment or moving the message with the old reference rejects with the message-not-found category, and no other message is touched

#### Scenario: A message removed by a person

- **WHEN** a listed message is moved out of the folder by a person before the consumer fetches its attachment
- **THEN** the fetch rejects with the message-not-found category

#### Scenario: A foreign reference is refused

- **WHEN** the reference is not one the adapter produced
- **THEN** the call rejects with the message-not-found category

### Requirement: The IMAP adapter moves the referenced message to the destination folder

The IMAP adapter SHALL move the referenced message to the destination folder with the server's atomic move when
the server supports it, and otherwise by copying it to the destination, flagging it for deletion and expunging it
from the source folder. The source message SHALL stay untouched when the copy fails. The moved message SHALL keep
its `Message-ID`. A destination that does not resolve to an existing folder SHALL reject with the
folder-not-found category before anything is copied or moved.

#### Scenario: A server with atomic move

- **WHEN** the server supports atomic move and a pending message is moved to `Inbox/Processed`
- **THEN** the message is no longer in the source folder, it is in the destination with the same `Message-ID`, and every other source message is untouched

#### Scenario: A server without atomic move

- **WHEN** the server does not support atomic move and a pending message is moved to `Inbox/Processed`
- **THEN** the message is copied to the destination with the same `Message-ID` and is no longer in the source folder

#### Scenario: A missing destination leaves the message in place

- **WHEN** the caller names a destination folder that does not exist
- **THEN** the move rejects with the folder-not-found category and the message is still in the source folder

### Requirement: IMAP folder paths follow the server's hierarchy

The IMAP adapter SHALL map a folder path of `/`-separated display names to the server's own hierarchy delimiter,
and SHALL map a first segment `Inbox` (case-insensitive) to the server's `INBOX`. A path that does not resolve to
an existing folder SHALL reject with the folder-not-found category.

#### Scenario: A nested folder on a server with a dot delimiter

- **WHEN** the caller names `Inbox/Processed` on a server whose hierarchy delimiter is `.`
- **THEN** the adapter addresses the server folder `INBOX.Processed`

#### Scenario: A missing folder

- **WHEN** the caller names `Inbox/Missing` and the server has no such folder
- **THEN** the call rejects with the folder-not-found category

### Requirement: The IMAP connection test resolves every folder and touches no message

The IMAP adapter SHALL test a connection by connecting over TLS, authenticating and resolving every folder the
caller names, without listing, fetching, flagging or moving any message, and SHALL close the connection
afterwards whatever the outcome.

#### Scenario: A complete configuration passes

- **WHEN** the secret is valid, the server accepts it and every named folder exists
- **THEN** the test resolves and no message's flags or location changed

#### Scenario: One missing folder among several

- **WHEN** the caller names `Inbox` and `Inbox/Processed` and only `Inbox` exists
- **THEN** the test rejects with the folder-not-found category

### Requirement: IMAP failures map to the neutral port errors

The IMAP adapter SHALL reject every failure with the port's single error type: a refused login as invalid
credentials, a TLS failure as mailbox unreachable, a missing folder as folder not found, a missing or invalidated
message or part as message not found, a connection refused, a name resolution failure, a timeout or a dropped
connection as provider unavailable, and any other server answer as unexpected response. No library or protocol
type SHALL be exposed by the error.

#### Scenario: An unreachable host is transient

- **WHEN** the host refuses the connection or does not answer within the timeout
- **THEN** the call rejects with the provider-unavailable category, so the consumer retries later

#### Scenario: The error carries no library object

- **WHEN** any IMAP call fails
- **THEN** the consumer receives a port error that carries no `cause`, no library object and no server text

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
