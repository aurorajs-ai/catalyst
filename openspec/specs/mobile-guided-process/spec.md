# mobile-guided-process Specification

## Purpose

Defines how a mobile application offers concrete business processes to concrete user profiles, and provides a reference process that proves the capability end to end.

## Requirements

### Requirement: Permissions decide the available processes
The application SHALL offer a user only the processes whose required permissions the account holds. It MUST NOT use OAuth scopes to identify the type of user.

#### Scenario: One process
- **WHEN** the account can use exactly one process
- **THEN** the application opens it directly after sign-in

#### Scenario: Several processes
- **WHEN** the account can use more than one process
- **THEN** the application shows a menu with only those processes

#### Scenario: No process
- **WHEN** the account can use no process
- **THEN** the application explains it and offers to sign out

#### Scenario: Direct link to a forbidden process
- **WHEN** the user opens the route of a process without its permissions
- **THEN** the application does not show it

### Requirement: The server decides whether an action is valid
The application MAY hide actions that do not apply to the state of a record, but the server MUST validate the state and the authorization of every action.

#### Scenario: State changed by someone else
- **WHEN** the user submits an action and the record is no longer in a valid state
- **THEN** the server rejects it, and the application explains it and refreshes the record

### Requirement: A photo can come from the camera or the gallery
A process that needs a photo SHALL let the user take it or choose it, see it and remove it before sending. The application SHALL reduce the photo to at most 1920 pixels on its longest side.

#### Scenario: Permission denied
- **WHEN** the user denies access to the camera
- **THEN** the application explains how to enable it and still offers the gallery

### Requirement: The reference process resolves a fixture item
The reference process SHALL list the fixture items in the `ERROR` state and let an authorized user resolve one with a positive whole quantity and one photo, after a confirmation.

#### Scenario: Item resolved
- **WHEN** an authorized user enters a quantity, adds a photo and confirms
- **THEN** the item moves to `READY`, keeps the quantity and the photo, and leaves the list

#### Scenario: Missing data
- **WHEN** the user submits without a quantity or without a photo
- **THEN** the application marks the missing field and sends nothing

#### Scenario: Role not authorized for the transition
- **WHEN** the account has no role authorized for the transition
- **THEN** the server rejects the action and the item keeps its state, quantity and photo, per BR-AUTOMATION-STATE-MACHINE-003

### Requirement: Resolving an item is atomic
The server SHALL save the quantity, the photo reference, the new state and its history together or save none of them. The photo MUST be private.

#### Scenario: Transition rejected
- **WHEN** the transition is rejected after the photo was received
- **THEN** no field of the item changes and the stored photo is deleted

#### Scenario: Not an image
- **WHEN** the request carries a file that is not a JPEG, PNG or WebP image, or is larger than 10 MB
- **THEN** the server rejects it and the item does not change
