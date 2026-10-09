## Purpose

Defines the platform's provider-neutral ability to read a mailbox — list its pending messages with attachment
metadata, fetch an attachment's content, move a message once processed, and test the connection — together with
the per-project binding of one mail provider, the isolation that keeps provider types inside its adapter, and
the behaviour of the Microsoft 365 adapter.

## ADDED Requirements

### Requirement: The platform exposes one mailbox reading port that knows no consumer

The platform SHALL expose a single abstract mailbox reading port that every consumer depends on. The port SHALL
receive the connection on every call — a mailbox address plus an opaque secret string whose internal format
belongs to the bound adapter — and SHALL NOT know which business entity owns the mailbox. Complying with
HR-PORTS-001, the port lives in the framework layer and imports nothing from any bounded context.

#### Scenario: A consumer reads a mailbox without naming a provider

- **WHEN** a bounded context needs to read a mailbox
- **THEN** it injects the port and passes the address and secret it holds, with no mail provider, protocol or HTTP type appearing in its imports or types

#### Scenario: Two mailboxes are read through the same port instance

- **WHEN** a consumer reads mailbox A and then mailbox B with different secrets through the same injected port
- **THEN** each call is authenticated with the secret passed in that call, and nothing from the connection of A is used for B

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
message, or in any value an error carries. Implements the read-side guarantee of BR-BPP-LEGAL-ENTITY-002 for the
consumer that decrypts `mailboxCredentials`.

#### Scenario: A rejected secret is reported without echoing it

- **WHEN** the identity provider rejects a client secret
- **THEN** the error carries the invalid-credentials category and a message in which neither the secret nor any token appears

### Requirement: Exactly one adapter is bound per project, and binding it is a code decision

The project SHALL bind exactly one implementation of the port, at a single composition point, with a fixed
binding. The choice SHALL NOT be read from an environment variable or any runtime switch. Selecting an adapter
per mailbox is out of scope for this capability.

#### Scenario: The bound adapter is visible in one place

- **WHEN** a reader asks which mail provider this deployment reads with
- **THEN** exactly one file answers it, naming the implementation directly with no branch and no environment read

### Requirement: Provider types are unreachable through the port's public surface

The port's public surface SHALL NOT export, name or re-export the adapter or any provider-specific type; the
adapter SHALL be reachable only through its own sub-barrel, imported by the composition point and the adapter's
own tests (HR-BARRELS-004). A test SHALL guard the property and SHALL be observed to fail when the adapter is
re-exported from the port's surface.

#### Scenario: Importing the port exposes no provider symbol

- **WHEN** the port's public barrel is imported
- **THEN** none of its exports and none of its source files name the adapter or a provider type

#### Scenario: The isolation guard is proven to be able to fail

- **WHEN** the guard is added
- **THEN** a re-export of the adapter is temporarily added to the port's barrel, the guard is observed to fail, and the re-export is reverted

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
