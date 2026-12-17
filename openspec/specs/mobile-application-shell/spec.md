# mobile-application-shell Specification

## Purpose

Defines the mobile application workspace that Catalyst solutions start from: where it runs, how its screens behave when the user navigates, and how it stays separate from projects that do not use it.

## Requirements

### Requirement: The application runs on the browser, Android and iOS
The mobile workspace SHALL produce one application that runs in a desktop browser for development, on Android 8.0 (API 26) or later, and on iOS 17.4 or later.

#### Scenario: Development in the browser
- **WHEN** a developer starts the mobile development server
- **THEN** the application renders in the browser and reflects a source change without a manual restart

#### Scenario: Installed on Android
- **WHEN** the application is built and installed on an Android emulator
- **THEN** it starts and shows the sign-in entry point

#### Scenario: Installed on iOS
- **WHEN** the application is built and installed on an iOS simulator
- **THEN** it starts and shows the sign-in entry point

### Requirement: A screen shows current data when the user returns to it
A screen that the navigation stack kept alive MUST show current data when the user returns to it, and MUST NOT show the values it read the first time.

#### Scenario: Return after a change
- **WHEN** the user opens an item from a list, changes it and goes back
- **THEN** the list shows the new state of that item

#### Scenario: Same screen, different record
- **WHEN** the user opens one record, goes back and opens another
- **THEN** the second screen shows only the data of the second record

### Requirement: A screen is identified by its route
Every screen that works on a record SHALL receive the identifier of that record in its route and MUST NOT depend on a globally selected record.

#### Scenario: Back navigation from a nested form
- **WHEN** the user opens a form from a record, leaves it and opens it again
- **THEN** the back action returns to that record each time

### Requirement: The user is warned before losing a form
The application SHALL ask for confirmation when the user leaves a form with unsaved changes, for every way to leave it. It MAY disable the back gesture instead while the form has changes.

#### Scenario: System back with changes
- **WHEN** the user changes a field and uses a link or the back button of the application or the device
- **THEN** the application asks for confirmation and keeps the form when the user cancels

#### Scenario: Back gesture with changes
- **WHEN** the user changes a field and swipes from the left edge on iOS
- **THEN** the gesture does nothing and the form keeps its values

#### Scenario: No changes
- **WHEN** the user leaves a form that has no changes
- **THEN** the application leaves without asking

### Requirement: Network failures are visible and recoverable
The application SHALL tell the user when a request fails because there is no connection, keep the entered data, and let the user retry.

#### Scenario: Submit without connection
- **WHEN** the user submits a form and the device has no connection
- **THEN** the application reports the connection failure and the form keeps its values and photos

### Requirement: The interface is translated
Every text of the application SHALL come from the translation catalog, with Spanish and English provided.

#### Scenario: Language change
- **WHEN** the language of the account is English
- **THEN** the application shows its texts in English

### Requirement: Generated projects receive the mobile workspace only on request
A project created by the CLI SHALL receive the mobile workspace, its scripts and its skill only when it asks for the mobile application, and an upgrade MUST NOT add them to a project that did not ask.

#### Scenario: Base template content
- **WHEN** the packager produces the base project template
- **THEN** that template contains no mobile workspace, script, skill or dependency, and installs without errors

#### Scenario: Shared development scripts
- **WHEN** a script that every project receives also serves the mobile workspace, as the one that assigns the development ports does
- **THEN** it checks that the workspace exists, and behaves as before in a project without it
