# Spec Delta

## MODIFIED Requirements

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
