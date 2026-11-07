# user-manual-search Specification

## Purpose
Lets the end user find the manual section that answers a question by typing it, in their language,
and records the searches that fail so the manual and the search can improve on evidence.

## Requirements

### Requirement: The backend answers lexical search over the manual sections

The backend SHALL expose an authenticated search operation over the manual sections of the requested
language. It SHALL load the compiled `manual.<lang>.json` at boot, with no database table and no
migration. Matching SHALL tolerate inflected forms of the same word in the language of the manual.
Results SHALL be ordered by relevance and SHALL carry, per section, its id, title, screen route and a
short excerpt.

#### Scenario: An inflected word finds its section

- **WHEN** the user searches «bloquear cuenta» in Spanish
- **THEN** a section that says «se bloquean las cuentas» is among the results

#### Scenario: An unauthenticated search is refused

- **WHEN** a request without a valid access token calls the search
- **THEN** it is rejected with HTTP 401

### Requirement: Search results respect the screen permissions of the user

The search SHALL NOT return a section whose screen permission the authenticated user does not hold.

#### Scenario: A section of a forbidden screen is not returned

- **WHEN** a user without the permission of the `iam` account screen searches a term that only the
  account chapter contains
- **THEN** the search returns no result

### Requirement: The search engine sits behind a port

The search engine SHALL be reached through a port owned by the consumer, with one adapter, so that no
engine type appears in the handler or in the transport (HR-PORTS-001, HR-ACL-001).

#### Scenario: The handler depends on the port only

- **WHEN** the search handler is read
- **THEN** it imports the port and no type of the search engine

### Requirement: Failed searches are recorded

The search SHALL record every search that a user submits in the help panel or on the `/manual` page
and that returns no result, and every such search whose results receive no click before the next
search or the panel closes, with the query text, the language and the time, and without the identity
of the user. The searches that the command palette runs while the user types, and the searches of the
assistant, SHALL NOT be recorded: a partial text is not evidence of a failed search, and a question to
the assistant is private.

#### Scenario: A search without results is recorded

- **WHEN** the user searches a text that matches no section
- **THEN** a record with that text, the language and the time exists
- **AND** the record carries no user or account identifier

#### Scenario: The palette records nothing

- **WHEN** the user types a text in the command palette that matches no section and closes it
- **THEN** no record of that text exists

### Requirement: The search ignores accents

The search SHALL return the same results for a word typed with or without its accents, in every
language of the manual and for every caller (help panel, `/manual` page, command palette and
assistant). The stored section text SHALL keep its accents, so a result excerpt shows the original
text.

#### Scenario: An unaccented word finds the accented section

- **WHEN** the user searches «configuracion» in Spanish
- **THEN** the section titled «Valores de configuración» is among the results

#### Scenario: Both spellings return the same results

- **WHEN** the user searches «configuración» and then «configuracion»
- **THEN** both searches return the same sections in the same order

#### Scenario: The excerpt keeps the accents

- **WHEN** the user searches «configuracion» and a result is returned
- **THEN** its excerpt contains the original text «configuración»
