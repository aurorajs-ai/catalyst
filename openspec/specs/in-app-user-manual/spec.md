# in-app-user-manual Specification

## Purpose
Gives the end user of an installed Aurora solution a manual that lives beside each screen, travels with
its package, matches the running version, and is read inside the application instead of a PDF.

## Requirements

### Requirement: The manual source is one Markdown file per screen and language

The manual of a bounded context SHALL be written as Markdown files under
`cliter/<bc>/manual/<lang>/`, one file per module screen (`<module>.md`). Each file SHALL open with a
frontmatter that declares the route of the screen it describes. The permission of a chapter SHALL be
the permission that the application's navigation tree declares for that route, so the manual never
holds a second copy of it. General chapters that belong to no bounded context SHALL live in
`docs/manual/<lang>/`, SHALL carry no route and no permission, and SHALL be listed before the
bounded-context chapters.

#### Scenario: A module screen has its manual file

- **WHEN** the manual of the `iam` account screen is written in Spanish
- **THEN** it is the file `cliter/iam/manual/es/account.md`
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
title, sanitized HTML and plain text) and `manual-index.<lang>.json` (the reading order). The HTML
SHALL be sanitized once, at compile time. Both outputs SHALL be build outputs that are never edited by
hand and never committed (HR-ARTIFACTS-001).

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

### Requirement: Each screen opens its own manual chapter as contextual help

The page header of a screen that has a manual chapter SHALL offer a help action. That action SHALL open
a side panel with the chapter of the current screen, without leaving the screen. A screen without a
chapter SHALL NOT show the help action.

#### Scenario: Help opens the chapter of the current screen

- **WHEN** the user presses the help action on the `iam` account list
- **THEN** a side panel opens with the account chapter
- **AND** the list keeps its state behind the panel

#### Scenario: No chapter, no help action

- **WHEN** a screen has no manual chapter
- **THEN** its page header shows no help action

### Requirement: A global help action opens the panel from any screen

The site header of the application layout SHALL offer a help action on every screen when the user's
manual index lists at least one chapter. That action SHALL open the help panel without a chapter,
with the search box focused, so a user who does not know which screen holds the answer can search the
manual and ask the assistant without leaving the current screen. The help action of a screen's page
header SHALL keep opening the chapter of that screen.

#### Scenario: Help from a screen without a chapter

- **WHEN** the user presses the global help action on a screen that has no manual chapter
- **THEN** the help panel opens with no chapter and the search box focused
- **AND** the screen keeps its state behind the panel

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
in the language of the chapter: `cliter/<bc>/manual/<lang>/videos/` for a bounded-context chapter,
`docs/manual/<lang>/videos/` for a general chapter. The steps SHALL find each control by its role and
its visible label, the same words the chapter uses. Each recording SHALL start from an empty database
with only its declared setup steps applied, outside the video, so that a video shows demonstration
data only. The compile script SHALL replace each marker with the video of its slug, and SHALL fail
when a marker has no video or a steps file has no marker.

#### Scenario: A declared video is recorded

- **WHEN** the recording script runs for a bounded context whose chapter declares a video with its
  steps file
- **THEN** it writes `cliter/<bc>/manual/media/<slug>.mp4` from those steps, starting at the declared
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

#### Scenario: A release checks every video and keeps only the needed changes

- **WHEN** `/manual:release` runs
- **THEN** the steps of every video run as a check
- **AND** only the videos of a bounded context with changes in the release, or with a changed steps
  file, get a new MP4
