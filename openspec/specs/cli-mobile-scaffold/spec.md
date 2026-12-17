# cli-mobile-scaffold Specification

## Purpose

Lets a team create an Aurora project that includes the mobile application, with its own name and identifier, ready to build and to receive framework updates.

## Requirements

### Requirement: The mobile application is an explicit choice of `catalyst new`
`catalyst new <app> --mobile <application-id>` SHALL create a project that includes the mobile workspace, its root scripts, its workspace configuration and its skill, all of them in the `aurora/scaffold` commit. Without `--mobile` the created files MUST be the ones created before this option existed.

#### Scenario: Project with mobile
- **WHEN** `catalyst new orion --mobile com.avvale.orion` finishes
- **THEN** `orion/mobile` exists, the workspace and the root scripts include it, the `catalyst-mobile` skill is installed and the `aurora/scaffold` commit contains those files

#### Scenario: Project without mobile
- **WHEN** `catalyst new orion` finishes
- **THEN** the project has no `mobile/` folder, no mobile script, workspace entry, dependency override or skill, and its lockfile has no `mobile` field

### Requirement: The application identifier is validated before anything is written
The identifier SHALL be accepted only when it is valid on Android and on iOS: two or more segments separated by dots, each one starting with a letter and holding only letters and digits. `--mobile-name` without `--mobile`, or an empty name, SHALL be rejected.

#### Scenario: Invalid identifier
- **WHEN** `catalyst new orion --mobile orion` runs
- **THEN** the command exits non-zero, explains the expected form with an example, and creates no folder

#### Scenario: Name without the application
- **WHEN** `catalyst new orion --mobile-name Orion` runs
- **THEN** the command exits non-zero naming `--mobile`, and creates no folder

### Requirement: Each project has its own application name and identifier
The generated application SHALL use the identifier of the project as Android application id and iOS bundle identifier, and the name of the project as the name the device shows. When `--mobile-name` is absent, the name SHALL be the project folder name.

#### Scenario: Identity on both platforms
- **WHEN** a project is created with `--mobile com.avvale.orion --mobile-name "Orion"`
- **THEN** the Android application id and the iOS bundle identifier are `com.avvale.orion`, both platforms show `Orion`, and the identifier and the name of the framework application appear in neither place

#### Scenario: Name with special characters
- **WHEN** the name is `L'Atelier & Co`
- **THEN** every native, web and configuration file stays valid and the device shows that exact name

#### Scenario: Default name
- **WHEN** a project is created with `catalyst new orion --mobile com.avvale.orion`
- **THEN** the application name is `orion`

### Requirement: The generated application starts without an example process
The generated mobile workspace MUST NOT contain the example process nor any reference to the `fixture` or `automation` bounded contexts. It SHALL offer one place where the project registers its own processes, and an upgrade MUST NOT overwrite what the project registered there.

#### Scenario: First start
- **WHEN** a signed-in user opens the application of a new project
- **THEN** it explains that no process is available and offers to sign out

#### Scenario: Project processes survive an upgrade
- **WHEN** the project registered a process and `catalyst upgrade` merges a newer scaffold
- **THEN** the registration of the project is kept

### Requirement: A user can sign in with the seeded OAuth application
In local development, the mobile application of a project with the `identity` package installed and its database seeded SHALL sign in without creating any OAuth record, and the web application MUST keep signing in.

#### Scenario: Local sign-in
- **WHEN** a user signs in from the mobile application against the local backend of a new project
- **THEN** the authorization request is accepted and the user reaches the start page of the application

### Requirement: The mobile workspace builds and passes its tests in the new project
A project created with `--mobile` SHALL build its mobile workspace and pass the tests it ships, with no hand edit, once the `identity` package is installed.

#### Scenario: Build and test
- **WHEN** `catalyst add identity` finishes in a project created with `--mobile`
- **THEN** the mobile build and the mobile tests exit 0

#### Scenario: Palette out of date
- **WHEN** the project changes a web palette and does not regenerate the mobile palette
- **THEN** a check shipped with the project fails
