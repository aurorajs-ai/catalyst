# backend-mailbox-sending Specification

## Purpose

Defines the platform's provider-neutral ability to send e-mail through a configured mailbox: the outbound providers,
the secret each one parses and templates, the transport each one builds for the platform mailer, and the guarantees
on credentials, TLS and hosts that every outbound provider keeps.

## Requirements

### Requirement: The outbound side declares its providers and knows no consumer

The platform SHALL declare a closed set of outbound mail providers — `SMTP`, `MICROSOFT_365` and `GOOGLE` — in the
framework layer, next to the mailbox reading port, and SHALL receive on every call an outbound connection made of a
mailbox address, an outbound provider and an opaque secret whose format belongs to that provider. Complying with
HR-PORTS-001, the outbound side SHALL import nothing from any bounded context and SHALL NOT know which entity owns
the mailbox.

#### Scenario: The catalog builds a transport from data only

- **WHEN** the `tools` catalog needs to send through a mailbox
- **THEN** it passes the address, an outbound provider from the declared set and the decrypted secret, and imports no outbound adapter directly

### Requirement: Each outbound provider publishes a descriptor with its parser, template and transport

Every outbound provider SHALL publish one descriptor holding: the parser of its secret (the same function used when
the transport is built), the JSON template of its secret, and a factory that builds a transport the platform mailer
accepts. A single composition point SHALL gather the descriptors in a record that covers every declared outbound
provider, so declaring a provider without a descriptor fails type checking. The choice of descriptor SHALL depend
only on the provider the connection declares, never on an environment variable.

#### Scenario: A provider without a descriptor does not compile

- **WHEN** a provider is added to the outbound provider set and no descriptor is registered for it
- **THEN** the build fails type checking the composition point's record of descriptors

#### Scenario: The parser used on save is the one used on send

- **WHEN** a secret passes the descriptor's parser on save
- **THEN** building the transport from that secret does not reject it for its format

### Requirement: Outbound secrets are validated without echoing them

A parser SHALL reject a secret that is not JSON, lacks a required field or carries an invalid value, with an
invalid-credentials error whose message names the offending field and contains no value of the secret, before any
network connection is opened. The mailbox address SHALL be a single e-mail address, otherwise the call SHALL be
rejected before any network connection.

#### Scenario: A missing SMTP password

- **WHEN** an SMTP secret lacks `password`
- **THEN** the parser rejects it naming `password`, and the message contains neither the host nor the username

#### Scenario: A malformed Google private key

- **WHEN** a Google secret carries a `privateKey` that is not a PEM private key
- **THEN** the parser rejects it naming `privateKey`, without echoing any part of the key

### Requirement: The SMTP provider sends over verified TLS with username and password

The SMTP secret SHALL be a JSON object with `host` (a host name or IP address), `port` (1–65535), `secure` (boolean),
`username` and `password` (non-empty strings). The transport SHALL use implicit TLS when `secure` is true and SHALL
require a STARTTLS upgrade before authenticating when `secure` is false, SHALL always verify the server certificate
and host name, and SHALL NOT send credentials over an unencrypted connection.

#### Scenario: A server without STARTTLS

- **WHEN** `secure` is false and the server does not offer STARTTLS
- **THEN** the send fails and the credentials are never sent

#### Scenario: An untrusted certificate

- **WHEN** the server presents a self-signed or host-mismatched certificate
- **THEN** the send fails and the credentials are never sent

### Requirement: The Microsoft 365 provider sends through Microsoft Graph app-only

The Microsoft 365 outbound secret SHALL have the same format and validation as the Microsoft 365 inbound secret
(tenant, client identifier, client secret). The transport SHALL obtain an app-only token with the client-credentials
grant, reusing a token for the same tenant, client and secret until shortly before it expires, and SHALL submit the
fully composed message, attachments included, to the Graph send-mail operation of the mailbox address. It SHALL send
requests only over HTTPS to the Microsoft identity platform host and the Microsoft Graph host, SHALL retry the
send-mail request only when the provider answers 429, and SHALL NOT add any Microsoft SDK dependency.

#### Scenario: A message with attachments is sent

- **WHEN** a message with a text body, an HTML body and a PDF attachment is sent through a Microsoft 365 mailbox
- **THEN** one send-mail request is made for the mailbox address carrying the composed message with the PDF

#### Scenario: A mail without an HTML body is not accepted

- **WHEN** a consumer composes a mail for the outbound port
- **THEN** the type accepts an HTML body, a text body or both, and rejects at compile time a mail with neither

#### Scenario: A text-only mail is sent

- **WHEN** a consumer sends a mail with a text body and no HTML body through an outbound mailbox
- **THEN** the mail is sent with that text body, and the platform mailer compiles no template for it

#### Scenario: A send answered 503 is not repeated

- **WHEN** the Graph send-mail request is answered 503
- **THEN** it is sent once and the send fails as provider unavailable, so the e-mail is never sent twice

#### Scenario: The identity provider rejects the client secret

- **WHEN** the token request is refused
- **THEN** the send fails with invalid credentials and neither the client secret nor any token appears in the error

### Requirement: The Google provider sends through Gmail SMTP with a service account

The Google outbound secret SHALL be a JSON object with `clientEmail` (the service account's e-mail address) and
`privateKey` (its PEM private key). The transport SHALL connect to Gmail's SMTP host over implicit TLS with a
verified certificate and authenticate with OAuth2 as the mailbox address, using a token minted from the service
account (domain-wide delegation), never a password.

#### Scenario: A Google mailbox sends

- **WHEN** a message is sent through a Google outbound mailbox whose service account is delegated for its address
- **THEN** the message is submitted to Gmail's SMTP host authenticated as the mailbox address

#### Scenario: A service account without delegation

- **WHEN** Google refuses to mint a token for the mailbox address
- **THEN** the send fails with invalid credentials and no token or key appears in the error

### Requirement: Outbound secrets and tokens never reach a log or an error

No outbound transport SHALL enable library logging or debug output that could write a command, a credential or a
token, and no error raised by the outbound side SHALL carry the secret, any part of it, a token or a library object
holding them.

#### Scenario: A failed SMTP login logs nothing sensitive

- **WHEN** an SMTP login is refused
- **THEN** no log line contains the username or password, and the error carries neither
