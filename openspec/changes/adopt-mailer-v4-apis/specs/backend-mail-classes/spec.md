# Spec Delta

## Purpose

Defines how the backend composes and sends e-mail through the platform mailer: template mails as mail classes that
render their own content, one send entry point, where a mail class lives in the code tree, and the stable
`Message-ID` of a mail that a retryable job may send again.

## ADDED Requirements

### Requirement: A template mail renders its own subject, template and data

Every mail the backend renders from a template SHALL be a mail class that receives only the business data of one
mail and returns its subject, its template and the template data. The subject SHALL be translated inside the mail
class, in the language the sender passes. The code that sends the mail SHALL pass recipients and business data, and
SHALL NOT build the subject, choose the template or shape the template data itself.

#### Scenario: The password-reset mail renders in the user's language

- **WHEN** the password-reset mail is rendered for a user whose language is Spanish, with a reset link and a validity of 24 hours
- **THEN** it returns the Spanish translation of the password-recovery subject, the `forgot-password` template, and template data holding that language, the link, the user name, the e-mail and the validity in hours

#### Scenario: The notice mail without an invoice

- **WHEN** the notice mail is rendered for a notice that is not about one invoice
- **THEN** it returns the subject and body keys of the `...WithoutInvoice` catalog for that notice type and template data with no invoice

#### Scenario: The notice mail with an invoice

- **WHEN** the notice mail is rendered for an invoice notice
- **THEN** its subject is the translated notice subject carrying the invoice number, and its template data carries the invoice it shows

### Requirement: Every backend send goes through the mailer's single send entry point

Every e-mail the backend sends SHALL be handed to the platform mailer through its single send operation, with a mail
class for a template mail and with plain mail options for a mail that has its own bodies (the PDF forward, the
mailbox sends). No backend source or test SHALL call the mailer's legacy options-only send operation.

#### Scenario: A template mail is sent by its class

- **WHEN** the forgot-password flow or the notice flow sends a mail
- **THEN** the platform mailer receives the mail class with the recipient and the business data, not a pre-built subject, template and context

#### Scenario: A mail with its own bodies is sent as options

- **WHEN** the PDF forward or a mailbox send goes out
- **THEN** the platform mailer receives the recipients, subject, bodies and attachments through the same send operation

#### Scenario: No legacy send remains

- **WHEN** backend source and tests are searched for calls to the mailer's legacy send operation
- **THEN** none is found

### Requirement: A mail class lives where its senders live

A mail class sent from ONE module SHALL live in that module's `application/mails/` folder; one sent from SEVERAL
modules of the same bounded context SHALL live in the bounded context's `shared/mails/` folder; a mail needed by
SEVERAL bounded contexts SHALL stay in the bounded context that owns its content, and the others SHALL ask for the
send through a cross-context port (HR-BRIDGES-004), never by importing it. No module SHALL host a mail under its own
`shared/`.

#### Scenario: A mail sent by one module

- **WHEN** a new mail is sent only by `iam/user`
- **THEN** it lives in `@app/iam/user/application/mails/`

#### Scenario: A mail sent by several modules of one bounded context

- **WHEN** a mail is sent by purchase-invoice flows and by mailbox ingestion of `business-partner-portal`
- **THEN** it lives in `@app/business-partner-portal/shared/mails/`

#### Scenario: A mail another bounded context needs

- **WHEN** a second bounded context needs to send a mail owned by `iam`
- **THEN** it sends it through a port of its own in `@bridges/`, and no file under its `@app/` imports from `@app/iam/`

### Requirement: The mail-class convention is documented where a developer looks for file placement

The backend project-structure skill SHALL describe the mail-class shape and the placement rule of this capability,
and its "I need a new file. Where does it go?" decision tree SHALL route a mail to that description.

#### Scenario: A developer asks where a new mail goes

- **WHEN** the decision tree of the backend project-structure skill is followed for a new template mail
- **THEN** it leads to the mail-class section, which states the three placement tiers and the cross-context port rule

### Requirement: A mail class fails at boot, not at send, when its dependencies are missing

A mail class SHALL be registered as a provider of its bounded context's composition root, so that a dependency it
cannot receive fails the application boot instead of the first send.

#### Scenario: A mail class whose dependency is missing

- **WHEN** a mail class depends on a service that no module of the application provides
- **THEN** the application does not boot, and the error names the mail class and the missing dependency

### Requirement: A notice sent again by a retry keeps its Message-ID

A notice mail of `business-partner-portal` SHALL carry a `Message-ID` derived from a key that identifies that notice
to that contact, so that a send repeated by a retry produces the same `Message-ID` and a recipient's mail system can
recognise the repetition. The key SHALL NOT be stored, and the platform SHALL NOT suppress a send because of it. The
password-reset mail SHALL NOT carry such a key, because every request mints a new link.

#### Scenario: A retried notice keeps its Message-ID

- **WHEN** the platform mailer retries the send of one notice to one contact after a timeout
- **THEN** every attempt carries the same `Message-ID`, and a later notice raised again for the same invoice and contact carries a new one

#### Scenario: Different contacts get different Message-IDs

- **WHEN** one notice goes to two contacts of the same legal entity
- **THEN** each mail carries a different `Message-ID`

#### Scenario: A password-reset mail has no derived Message-ID

- **WHEN** a user requests two reset links
- **THEN** each mail carries the `Message-ID` the mailer assigns by default, and they differ
