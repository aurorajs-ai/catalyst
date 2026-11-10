# tools-assistant-chat Specification

## Purpose

Gives the manual assistant a floating, compact, non-modal chat that stays on screen while the
assistant navigates, opens forms and starts tours, so the user and the assistant share the screen.

## Requirements

### Requirement: The chat is a floating, non-modal, collapsible widget

The chat SHALL be a floating widget with no backdrop and no focus trap: the page behind it SHALL
stay visible and interactive while it is open. It SHALL take a small part of the screen and SHALL
collapse to a launcher button. A click on the page SHALL NOT close it. The widget SHALL be offered
only to accounts that hold `tools.assistant.ask` while the assistant switch is on.

#### Scenario: The page stays usable with the chat open

- **WHEN** the chat is open and the user clicks a button of the page behind it
- **THEN** the page reacts to the click and the chat stays open

#### Scenario: The chat collapses to its launcher

- **WHEN** the user collapses the chat
- **THEN** only the launcher button remains, and pressing it shows the conversation as it was

#### Scenario: No permission, no launcher

- **WHEN** an account without `tools.assistant.ask` uses the application
- **THEN** neither the launcher nor the chat is shown

### Requirement: The chat shows an empty state, its progress and the latest message

An empty conversation SHALL show an empty state with a short explanation and a few example
questions; choosing one SHALL ask it. While a question is in progress, the chat SHALL show the
assistant's steps (for example «reading the manual», «preparing the action») and their status. A
long conversation SHALL keep the latest message in view and SHALL offer a control to jump back to it
after the user scrolls up.

#### Scenario: An example question from the empty state

- **WHEN** the user opens an empty chat and chooses an example question
- **THEN** that question is sent and the empty state is replaced by the conversation

#### Scenario: Steps while the assistant works

- **WHEN** a question is in progress
- **THEN** the chat shows the current step as running and the finished steps as done

#### Scenario: Back to the latest message

- **WHEN** the user scrolls up in a long conversation and a new answer arrives
- **THEN** a control to jump to the latest message appears, and using it shows the new answer

### Requirement: Each answer can be rated from the chat

Each answer SHALL offer a «useful» and a «not useful» control; «not useful» SHALL ask for one reason
(missing information, incorrect, unclear) before sending. A rated answer SHALL show the rating and
SHALL NOT offer the controls again.

#### Scenario: The user rates an answer as not useful

- **WHEN** the user chooses «not useful» on an answer and picks «incorrect»
- **THEN** the rating is sent for that answer and the controls are replaced by the rating

### Requirement: The conversation survives navigation

The widget SHALL be mounted once in the application layout, outside the routed screens. The
conversation (messages, citations, offered actions, open or collapsed state) SHALL live in a
root-level state, so it survives every route change, including the ones a guided action performs. A
full page reload SHALL start an empty conversation (it is not persisted).

#### Scenario: A guided action keeps the conversation

- **WHEN** the user runs a guided action that navigates to another screen
- **THEN** the chat shows the same conversation on the new screen

### Requirement: The manual search and reader stay in the help sheet

The manual search and the chapter reader SHALL stay in the existing help sheet. A citation clicked
in the chat SHALL open the help sheet on the cited section. While the sheet is open, the chat SHALL
keep its conversation and SHALL sit behind the sheet; when the sheet closes, the chat SHALL be as
the user left it.

#### Scenario: A citation opens the sheet

- **WHEN** the user clicks a cited section in the chat
- **THEN** the help sheet opens on the chapter that holds that section

#### Scenario: Closing the sheet returns to the chat

- **WHEN** the user closes the help sheet opened from a citation
- **THEN** the chat is shown with the same conversation and the same open state

### Requirement: The chat never covers a step of a guided tour

While a guided tour runs, neither the chat nor its launcher SHALL be shown. When the tour ends or is
closed, the chat SHALL return to the state it had when the tour started.

#### Scenario: A tour hides the chat

- **WHEN** a guided action starts the tour of a screen while the chat is open
- **THEN** the chat and its launcher disappear while the tour runs, and no tour step is covered

#### Scenario: The chat comes back after the tour

- **WHEN** the user finishes or closes that tour
- **THEN** the chat reappears open, with the same conversation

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
