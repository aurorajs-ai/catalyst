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
