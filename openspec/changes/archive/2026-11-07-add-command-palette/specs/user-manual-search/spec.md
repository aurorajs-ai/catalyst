## MODIFIED Requirements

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

## ADDED Requirements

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
