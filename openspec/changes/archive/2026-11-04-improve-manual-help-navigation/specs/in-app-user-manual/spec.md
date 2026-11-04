## MODIFIED Requirements

### Requirement: The manual is read inside the application

The application SHALL expose a `/manual` route that shows the manual index beside the selected chapter
and that chapter's table of contents. The manual SHALL use the session, theme and language of the
application. A section whose screen permission the user does not hold SHALL NOT be listed or shown to
that user, consistent with permission-gated navigation. The user menu SHALL offer a "User manual"
entry, between the account entry and the sign-out entry, that opens `/manual`. The entry SHALL be
shown only when the manual index of that user is not empty. The manual SHALL NOT have a permission of
its own: the screen permission of each chapter decides what the user reads.

The `/manual` page SHALL offer a search box above the index and the chapter. The results of a search
SHALL replace the chapter column until the user opens one of them or clears the search. The index and
the chapter column SHALL scroll independently of each other, so the index stays visible while the user
reads a long chapter. Every chapter and section the user opens on the page SHALL be a navigation of the
browser, so the back and forward actions of the browser move through them; the page SHALL NOT add back
and forward controls of its own.

#### Scenario: The user opens the manual

- **WHEN** an authenticated user opens `/manual`
- **THEN** the index and the first chapter render in the application's language and theme

#### Scenario: A chapter of a screen the user cannot open is hidden

- **WHEN** a user without the permission of the `iam` account screen opens `/manual`
- **THEN** the index does not list the account chapter
- **AND** navigating to that chapter's address does not show its content

#### Scenario: The user menu opens the manual

- **WHEN** a user whose manual index lists at least one chapter opens the user menu
- **THEN** the menu shows "User manual" between the account entry and the sign-out entry
- **AND** selecting it opens `/manual`

#### Scenario: No readable chapter, no manual entry

- **WHEN** a user whose manual index is empty opens the user menu
- **THEN** the menu shows no "User manual" entry

#### Scenario: The page shows search results in the chapter column

- **WHEN** the user searches "crear una cuenta" on `/manual`
- **THEN** the results replace the chapter column
- **AND** the index stays visible beside them

#### Scenario: The index stays in place while the chapter scrolls

- **WHEN** the user scrolls down a chapter longer than the window on `/manual`
- **THEN** the index does not move
- **AND** the index scrolls on its own when it is longer than the window

#### Scenario: The browser goes back to the previous chapter

- **WHEN** the user opens the "Listados" chapter through a link of the account chapter on `/manual`
  and presses the back action of the browser
- **THEN** the page shows the account chapter again

### Requirement: A global help action opens the panel from any screen

The site header of the application layout SHALL offer a help action on every screen when the user's
manual index lists at least one chapter. It SHALL be the only help action of the application: the
page header of a screen SHALL NOT offer a help action of its own. The action SHALL open the help panel
without leaving the current screen. When a chapter documents the current screen, the panel SHALL open
on that chapter. The chapter of the current screen SHALL be the chapter whose route is the longest
route that is equal to the address of the screen or that the address continues with a `/`: the form
`/iam/account/edit/<id>` opens the chapter of `/iam/account`, and `/iam/accounting` does not. When no
chapter documents the current screen, the panel SHALL open without a chapter, with the search box
focused, so a user who does not know which screen holds the answer can search the manual and ask the
assistant.

#### Scenario: Help on a list opens its chapter

- **WHEN** the user presses the help action on the `iam` account list
- **THEN** the help panel opens with the account chapter
- **AND** the list keeps its state behind the panel

#### Scenario: Help on a form opens the chapter of its screen

- **WHEN** the user presses the help action while editing an account at `/iam/account/edit/<id>`
- **THEN** the help panel opens with the account chapter

#### Scenario: A route that only shares the start of a word does not match

- **WHEN** a chapter declares the route `/iam/account` and the user presses the help action at
  `/iam/accounting`
- **THEN** the help panel does not open the account chapter

#### Scenario: Help from a screen without a chapter

- **WHEN** the user presses the help action on a screen that has no manual chapter
- **THEN** the help panel opens with no chapter and the search box focused
- **AND** the screen keeps its state behind the panel

#### Scenario: No help action in the page header

- **WHEN** the user opens any list or form screen
- **THEN** its page header shows no help action

#### Scenario: Empty index, no global help action

- **WHEN** the user's manual index is empty
- **THEN** the site header shows no global help action

## ADDED Requirements

### Requirement: A search result opens the section it matched

Opening a search result SHALL open the chapter of that result and bring the section of the result
into view, in the help panel and on the `/manual` page. A link to a section of the manual, followed
inside the help panel, SHALL bring that section into view in the same way. Opening a citation of the
assistant SHALL open the help panel on the chapter of the citation and bring its section into view.

#### Scenario: A result in the help panel opens at its section

- **WHEN** the user searches "crear una cuenta" in the help panel and opens the result "Crear una
  cuenta" of the account chapter
- **THEN** the help panel shows the account chapter
- **AND** the section "Crear una cuenta" is in view

#### Scenario: A result on the page opens at its section

- **WHEN** the user opens the result "Crear una cuenta" on `/manual`
- **THEN** the page shows the account chapter at the address of that section
- **AND** the section "Crear una cuenta" is in view

#### Scenario: A citation of the assistant opens at its section

- **WHEN** the user opens a citation of the assistant that points to the section "Crear una cuenta"
- **THEN** the help panel shows the account chapter with that section in view

### Requirement: The help panel keeps a navigation history

The help panel SHALL offer back and forward actions below its search box. Each chapter or section the
user opens in the panel, through a search result, a link or a citation, SHALL be one entry of the
history. Back SHALL return to the previous entry and forward SHALL return to the next one; each action
SHALL be disabled when there is no entry in its direction. Opening a new entry after going back SHALL
discard the entries that were ahead. A list of search results SHALL NOT be an entry of the history.
Each time the panel opens, its history SHALL start again with the content it opens on.

#### Scenario: Back returns to the chapter before a link

- **WHEN** the user opens the help panel on the account chapter and follows its link to "Listados"
- **AND** the user presses back
- **THEN** the help panel shows the account chapter again
- **AND** forward is enabled and returns to "Listados"

#### Scenario: Search results are not an entry

- **WHEN** the user on the account chapter searches, opens a result of the "Listados" chapter and
  presses back
- **THEN** the help panel shows the account chapter, not the list of results

#### Scenario: A new entry discards the entries ahead

- **WHEN** the user goes back from "Listados" to the account chapter and then follows a link to
  "Formularios"
- **THEN** forward is disabled

#### Scenario: Reopening the panel starts a new history

- **WHEN** the user closes the help panel after following several links and opens it again on the
  account list
- **THEN** the help panel shows the account chapter
- **AND** back and forward are disabled

### Requirement: Clearing the search restores the previous content

In the help panel and on the `/manual` page, clearing the search, with the clear action or by emptying
the search box, SHALL remove the results and show again the content that was shown before the search:
the chapter, or the empty panel when the panel had no chapter.

#### Scenario: Clearing returns to the chapter

- **WHEN** the user on the account chapter of the help panel searches "filtrar" and then presses the
  clear action
- **THEN** the results disappear
- **AND** the help panel shows the account chapter again

#### Scenario: An emptied box behaves like the clear action

- **WHEN** the user on `/manual` searches "filtrar" and then deletes the whole text of the search box
- **THEN** the results disappear
- **AND** the page shows the chapter that it showed before the search

## REMOVED Requirements

### Requirement: Each screen opens its own manual chapter as contextual help

**Reason**: The site-header help action now opens the chapter of the current screen, so a second help
action in the page header of each screen repeats it. The page-header action also existed only on the
screens generated after it was introduced (9 of 81 lists), so most screens had no contextual help.

**Migration**: Press the help action of the site header; on a screen with a chapter it opens that
chapter. Generated screens lose the page-header action through the generator templates and an edit of
the already generated files.
