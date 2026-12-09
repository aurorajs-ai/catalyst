# in-app-user-manual Specification

## Purpose
Gives the end user of an installed Aurora solution a manual that lives beside each screen, travels with
its package, matches the running version, and is read inside the application instead of a PDF.

## Requirements

### Requirement: The manual source is one Markdown file per screen and language

The manual of a bounded context SHALL be written as Markdown files under
`blueprint/<bc>/manual/<lang>/`, one file per module screen (`<module>.md`). Each file SHALL open with a
frontmatter that declares the route of the screen it describes. The permission of a chapter SHALL be
the permission that the application's navigation tree declares for that route, so the manual never
holds a second copy of it. General chapters that belong to no bounded context SHALL live in
`docs/manual/<lang>/`, SHALL carry no route and no permission, and SHALL be listed before the
bounded-context chapters.

#### Scenario: A module screen has its manual file

- **WHEN** the manual of the `iam` account screen is written in Spanish
- **THEN** it is the file `blueprint/iam/manual/es/account.md`
- **AND** its frontmatter declares the route of the account screen
- **AND** its compiled sections carry the permission of that route in the navigation tree

#### Scenario: A file without the screen route is rejected

- **WHEN** a manual file of a bounded context has no route in its frontmatter
- **THEN** the manual compilation fails and names that file

#### Scenario: A route outside the navigation tree is rejected

- **WHEN** a manual file declares a route that no item of the navigation tree has
- **THEN** the manual compilation fails and names that file and that route

### Requirement: The build compiles the manual into derived JSON outputs

Each build of the application SHALL compile every installed manual file, per language, into two
derived outputs: `manual.<lang>.json` (one entry per section with its id, screen route, permission,
navigation path, title, sanitized HTML and plain text) and `manual-index.<lang>.json` (the reading
order). Each chapter of the reading order SHALL carry the guided actions declared for its screen route
in `blueprint/<bc>/actions.yaml`, resolved to the language of the output, and an empty list when the screen
declares none. The HTML SHALL be sanitized once, at compile time. Both outputs SHALL be build outputs
that are never edited by hand and never committed (HR-ARTIFACTS-001).

#### Scenario: The outputs are regenerated on every build

- **WHEN** a manual file changes and the application is built
- **THEN** `manual.<lang>.json` carries the changed section
- **AND** `git status` does not list either output

#### Scenario: Unsafe markup does not reach the outputs

- **WHEN** a manual file contains a `<script>` element or an `on*` event attribute
- **THEN** the compiled HTML of that section contains neither

#### Scenario: Section ids are stable

- **WHEN** the manual is compiled twice from the same sources
- **THEN** every section keeps the same id

#### Scenario: A chapter carries the actions of its screen

- **WHEN** `blueprint/tools/actions.yaml` declares `create-key-value` for `/tools/key-value` and the
  manual is compiled in English
- **THEN** the key-value chapter of `manual-index.en.json` carries that action with the label "Create
  a key-value"
- **AND** a chapter whose screen declares no action carries an empty list

#### Scenario: Every section carries its navigation path

- **WHEN** the manual is compiled in Spanish
- **THEN** every section of `manual.es.json` carries a navigation path, a list of the names the user
  follows to reach it
- **AND** a section of a general chapter that declares no navigation marker carries an empty list

### Requirement: The manual index follows the navigation tree of the application

The reading order of the manual SHALL follow the order of the application's navigation tree: general
chapters first, then each bounded context and module in the order the navigation shows them. A
package installed later SHALL appear in the index without a hand-maintained menu.

#### Scenario: A newly installed package appears in the index

- **WHEN** a package with a manual is installed and the application is built
- **THEN** the manual index lists its chapters at the position of its entry in the navigation tree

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

### Requirement: Process examples are silent looping videos without a player

A manual section MAY embed MP4 (H.264) examples. The application SHALL render them muted, looping,
inline and starting on their own, without player controls. When the user prefers reduced motion, the
videos SHALL NOT start on their own.

#### Scenario: An example plays inline on a phone

- **WHEN** a section with a video example opens on a mobile browser
- **THEN** the video plays inline, muted and looping, with no player controls

#### Scenario: Reduced motion is respected

- **WHEN** the operating system of the user prefers reduced motion
- **THEN** the video example does not start on its own

### Requirement: Process examples are recorded by a script from declared steps

Every video example SHALL come from a recording script that runs declared steps against the
application; no video SHALL be recorded by hand. A chapter SHALL declare a video with the marker
`<!-- video: <slug> -->`, and its steps SHALL live in the `videos/<slug>.yaml` file beside the chapter,
in the language of the chapter: `blueprint/<bc>/manual/<lang>/videos/` for a bounded-context chapter,
`docs/manual/<lang>/videos/` for a general chapter. The steps SHALL find each control by its role and
its visible label, the same words the chapter uses. Each recording SHALL start from an empty database
with only its declared setup steps applied, outside the video, so that a video shows demonstration
data only. The compile script SHALL replace each marker with the video of its slug, and SHALL fail
when a marker has no video or a steps file has no marker.

#### Scenario: A declared video is recorded

- **WHEN** the recording script runs for a bounded context whose chapter declares a video with its
  steps file
- **THEN** it writes `blueprint/<bc>/manual/media/<slug>.mp4` from those steps, starting at the declared
  route with the session already open

#### Scenario: A video of a general chapter is recorded

- **WHEN** the recording script runs for the general chapters and a general chapter declares a video
  with its steps file
- **THEN** it writes `docs/manual/media/<slug>.mp4` from those steps
- **AND** the compiled general chapter shows that video in place of its marker

#### Scenario: A renamed label breaks the recording

- **WHEN** a screen changes the label of a control that the steps of a video name
- **THEN** the recording script fails and names the video and the step

#### Scenario: Each video starts from the same state

- **WHEN** two videos of one bounded context are recorded in one run
- **THEN** each video shows only the data of its own setup steps, never the data that another video
  created

#### Scenario: A marker without its video fails the compile

- **WHEN** a chapter declares `<!-- video: <slug> -->` and its MP4 file does not exist
- **THEN** the compile script fails and names the chapter and the slug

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

### Requirement: The application reads the guided actions with the manual index

The manual index that the application loads for the user SHALL carry, per chapter, the guided actions
of its screen, and only for the chapters the user may read, so an action of a screen the user may not
open never reaches the application. Running a guided action SHALL be a capability of the framework,
available to every part of the application that shows actions: it SHALL navigate to the declared
route, open the creation form for an action of kind `create`, and start the declared tour only when
the caller asks for it. It SHALL NOT submit or save anything (implements
BR-TOOLS-ASSISTANT-USAGE-002).

#### Scenario: The index carries the actions of a readable chapter

- **WHEN** a user with the permission of the key-value screen loads the manual index
- **THEN** the key-value chapter carries the action `create-key-value`

#### Scenario: A forbidden chapter brings no action

- **WHEN** a user without the permission of the key-value screen loads the manual index
- **THEN** no chapter of the index carries `create-key-value`

#### Scenario: An application without the assistant runs actions

- **WHEN** an application without the `tools` bounded context shows a guided action of another
  bounded context and the user chooses it
- **THEN** the application navigates to its screen and, for a creation, opens its form

### Requirement: The compile derives the navigation path of each screen from the navigation tree

The manual compile SHALL compute, for each chapter with a route, the path of its screen from the
navigation tree: the label of its sidebar group (when the group shows one), its parent items from the
outermost one, and its own item. Each name SHALL be resolved per language from the application's
translation files, so the path matches the menu the user sees. A missing translation key SHALL fail the
compile.

#### Scenario: A platform screen in Spanish

- **WHEN** the manual is compiled in Spanish and the account chapter declares the route `/iam/account`
- **THEN** each section of the account chapter carries the path `Plataforma`, `IAM`, `Cuentas`

#### Scenario: The same screen in English

- **WHEN** the manual is compiled in English
- **THEN** each section of the account chapter carries the path `Platform`, `IAM`, `Accounts`

#### Scenario: A business screen of the projects group

- **WHEN** a chapter declares the route of an item that the sidebar shows in its projects group
- **THEN** its path starts with the label of that group in the language of the output (`Proyectos` in
  Spanish)

#### Scenario: A group without a label

- **WHEN** a chapter declares the route of an item of a sidebar group that shows no label
- **THEN** its path starts with the outermost item, with no group name

#### Scenario: A missing translation fails the compile

- **WHEN** an item on the path of a chapter's screen has a translation key that the translation file
  of one language does not hold
- **THEN** the compile fails naming the key and the language

### Requirement: A section declares its own navigation with a marker

A section MAY carry the marker `<!-- nav: <translation key>[, <translation key>...] -->` on its own
line. Each key SHALL be resolved per language from the application's translation files, the first
segment of the key naming its translation scope. In a chapter with a route, the resolved names SHALL
be appended to the path of the screen; in a general chapter they SHALL be the full path of the
section. An unknown key, or a second marker in one section, SHALL fail the compile.

#### Scenario: A tab of a screen

- **GIVEN** the legal-entity chapter, whose screen path in Spanish is `Proyectos`, `Portal de
  Partners`, `Maestros`, `Sociedades`
- **WHEN** its section about contacts carries `<!-- nav: business-partner-portal.legal-entity.Contacts -->`
- **THEN** that section carries the path `Proyectos`, `Portal de Partners`, `Maestros`, `Sociedades`,
  `Contactos`
- **AND** the other sections of the chapter keep the screen path

#### Scenario: A control of the application shell

- **WHEN** a section of a general chapter carries `<!-- nav: navigation.Help -->` and the manual is
  compiled in Spanish
- **THEN** that section carries the path `Ayuda`

#### Scenario: An unknown key fails the compile

- **WHEN** a section carries `<!-- nav: navigation.DoesNotExist -->`
- **THEN** the compile fails naming the chapter, the key and the language

#### Scenario: Two markers in one section fail the compile

- **WHEN** one section carries two `nav:` markers
- **THEN** the compile fails naming the chapter and the section

### Requirement: The chapter shows the navigation path to its reader

The compiled HTML SHALL show the navigation path to the person who reads the chapter: at the start of
the introduction of every chapter with a route, and in place of each `nav:` marker, with the full path
of that section. The path SHALL be written in the language of the chapter, with a label from the
application's translation files, and SHALL reach the plain text of the section as well.

#### Scenario: The introduction of a screen chapter

- **WHEN** a user opens the account chapter in Spanish
- **THEN** its introduction starts with the path `Plataforma > IAM > Cuentas`

#### Scenario: The marker is replaced by the path

- **WHEN** a user opens the section about contacts of the legal-entity chapter in Spanish
- **THEN** the section shows `Proyectos > Portal de Partners > Maestros > Sociedades > Contactos` where the
  marker was, and never the marker itself

#### Scenario: A chapter without introduction text

- **WHEN** a chapter with a route has no text before its first H2
- **THEN** the compile gives it an introduction section that holds the path

### Requirement: The site header names its controls in the language of the user

Every control of the site header SHALL show its name, as tooltip or label, in the language the user
has chosen, from the application's translation files: search, help, language, fullscreen (and exit
fullscreen), palette and theme, and the options of the theme menu. No control or option SHALL show a
hard-coded English name.

#### Scenario: The header in Spanish

- **WHEN** a user whose language is Spanish hovers over the language control of the site header
- **THEN** the tooltip reads `Idioma`

#### Scenario: Fullscreen names its current action

- **WHEN** the application is in fullscreen and the user hovers over the fullscreen control in Spanish
- **THEN** the tooltip names the action of leaving fullscreen in Spanish

#### Scenario: The theme menu options in Spanish

- **WHEN** a user whose language is Spanish opens the theme menu of the site header
- **THEN** its options read `Claro`, `Oscuro` and `Sistema`
