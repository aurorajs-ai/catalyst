## ADDED Requirements

### Requirement: The chat can start a new conversation

The chat header SHALL offer a «Nueva conversación» control. Activating it SHALL empty the messages
shown and SHALL start another conversation id, so that the next question is sent with no prior turns.
The assistant SHALL stay on and the chat SHALL stay open: the control SHALL NOT turn the assistant
status off, collapse the chat or hide the launcher.

#### Scenario: New conversation empties the chat

- **WHEN** the chat shows messages and the user activates «Nueva conversación»
- **THEN** the chat shows its empty state and the next question is sent under a different conversation id

#### Scenario: The assistant stays on

- **WHEN** the user activates «Nueva conversación»
- **THEN** the chat stays open and the launcher remains available, with no need to reload the assistant status

### Requirement: The chat stays usable while a form dialog is open

While a form dialog is open, the user SHALL be able to click and type in the chat. Interacting with the
chat SHALL NOT close the dialog and SHALL NOT discard the values already typed in its form.

#### Scenario: Typing in the chat keeps the dialog and its values

- **WHEN** a form dialog is open with values typed in it and the user clicks the chat input and types a question
- **THEN** the dialog stays open, its typed values are unchanged, and the chat input receives the text

#### Scenario: Sending a question with a dialog open

- **WHEN** a form dialog is open and the user sends a question from the chat
- **THEN** the chat shows the answer and the dialog stays open with its values
