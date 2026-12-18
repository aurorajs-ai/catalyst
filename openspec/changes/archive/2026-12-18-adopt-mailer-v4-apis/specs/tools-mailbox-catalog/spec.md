# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
