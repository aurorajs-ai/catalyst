## REMOVED Requirements

### Requirement: The platform exposes one mailbox reading port that knows no consumer

**Reason**: The connection now also carries the mail provider it is read with, so the requirement and its scenario
"A consumer reads a mailbox without naming a provider" are no longer true.
**Migration**: Replaced by "The mailbox reading port receives the provider with each connection and knows no
consumer". Callers add `provider` to the connection they build; no caller exists yet (T-151 is the first).

### Requirement: Exactly one adapter is bound per project, and binding it is a code decision

**Reason**: A deployment reads Microsoft 365 and IMAP mailboxes side by side, so the port is no longer bound to one
adapter; it is bound to a dispatcher that routes each call by the connection's provider.
**Migration**: Replaced by "The port is bound to a per-mailbox dispatcher, and binding it is a code decision". The
composition point binds the dispatcher instead of the Microsoft 365 adapter; consumers keep injecting the port.

### Requirement: Provider types are unreachable through the port's public surface

**Reason**: The port now names its providers by design, so "no provider symbol on the surface" is no longer true;
what stays forbidden is any adapter and any library or protocol type.
**Migration**: Replaced by "Adapter and library types are unreachable through the port's public surface". The
isolation guard is rewritten to match.

## ADDED Requirements

### Requirement: The mailbox reading port receives the provider with each connection and knows no consumer

The platform SHALL expose a single abstract mailbox reading port that every consumer depends on. The port SHALL
receive the connection on every call — a mailbox address, the mail provider the mailbox is read with, and an
opaque secret string whose internal format belongs to that provider's adapter — and SHALL NOT know which business
entity owns the mailbox. The provider SHALL be one of a closed set of names the port declares: `MICROSOFT_365`
and `IMAP`. Complying with HR-PORTS-001, the port lives in the framework layer and imports nothing from any
bounded context.

#### Scenario: A consumer names the provider from the port's set and no adapter

- **WHEN** a bounded context needs to read a mailbox
- **THEN** it injects the port and passes the address, a provider name taken from the port's provider set, and the secret it holds, with no adapter, mail library, protocol or HTTP type appearing in its imports or types

#### Scenario: Two mailboxes are read through the same port instance

- **WHEN** a consumer reads mailbox A and then mailbox B with different secrets through the same injected port
- **THEN** each call is authenticated with the secret passed in that call, and nothing from the connection of A is used for B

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
protocol; it MAY name the providers through its provider set. Its public barrel SHALL export exactly the port,
the error type, the error category set, the inbox folder name and the provider set. Each adapter SHALL be
reachable only through its own sub-barrel, imported by the composition point and the adapter's own tests
(HR-BARRELS-004), and an adapter's sub-barrel SHALL export only its adapter, never a type of the library it uses.
A test SHALL guard the property and SHALL be observed to fail when an adapter is re-exported from the port's
surface.

#### Scenario: Importing the port exposes the provider set and no adapter

- **WHEN** the port's public barrel is imported
- **THEN** it exports exactly the port, the error type, the error category set, the inbox folder name and the provider set, and no adapter

#### Scenario: The port's sources reach no adapter and no library

- **WHEN** the port's own non-test source files are inspected
- **THEN** none of them imports an adapter submodule, the IMAP library or an HTTP or Graph type, even though they name the providers

#### Scenario: No IMAP library type leaves the IMAP adapter

- **WHEN** the IMAP adapter's sub-barrel is imported
- **THEN** it exports only the IMAP adapter, and no exported signature of it names a type of the IMAP library

#### Scenario: The isolation guard is proven to be able to fail

- **WHEN** the guard is extended
- **THEN** a re-export of the IMAP adapter is temporarily added to the port's barrel, the guard is observed to fail, and the re-export is reverted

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

The IMAP adapter SHALL disable the IMAP library's own logging, so no command, response, credential or server
detail of the connection is written to any log. Implements the read-side guarantee of BR-BPP-LEGAL-ENTITY-002 for
IMAP credentials.

#### Scenario: A failed login logs nothing

- **WHEN** a login fails and the call rejects
- **THEN** no log line was written by the IMAP library, and neither the password nor the username appears in any log line or in the error
