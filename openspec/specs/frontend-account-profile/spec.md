# frontend-account-profile Specification

## Purpose
Gives the authenticated user a profile dialog, opened from the user menu, to view and edit their own
account data and photo and to change their own password, backed by the self-service API.

## Requirements

### Requirement: The profile opens as a dialog from the user menu

Selecting "Account" in the user menu SHALL open a modal dialog over the current screen, without
changing the route. The dialog SHALL show a navigation with two sections, "Account" and "Security",
open on "Account", and SHALL be closable without saving. Every visible text of the dialog SHALL be
translated in English and Spanish.

#### Scenario: Opening the profile keeps the current screen

- **GIVEN** the user is on any screen of the admin layout
- **WHEN** the user selects "Account" in the user menu
- **THEN** the profile dialog opens on the "Account" section and the URL does not change

#### Scenario: Switching sections

- **WHEN** the user selects "Security" in the dialog navigation
- **THEN** the dialog shows the password form and keeps the account data entered so far in the other section

### Requirement: The Account section edits the user's own data

The "Account" section SHALL show, prefilled from the current account, the photo (or the initials
avatar), name, surname, username, email, mobile and language. Name, username and email SHALL be
required; email SHALL be a valid address; each field SHALL honour the maximum length of its column.
Saving SHALL send only the personal fields through `iamUpdateMeAccount`, never an account id. On
success the dialog SHALL show a confirmation and reload the session surface so the user menu shows
the new name, email and avatar; on failure it SHALL keep the entered values and show the translated
server error.

#### Scenario: Saving updates the user menu

- **WHEN** the user changes the name and saves
- **THEN** `iamUpdateMeAccount` is called with the new name and no account id
- **AND** after it succeeds the session surface is reloaded and the user menu shows the new name

#### Scenario: A taken username shows the translated error

- **WHEN** the server answers the save with `iam.error.uniqueUsername`
- **THEN** the dialog shows the translated message and keeps the entered values

#### Scenario: Invalid input is not sent

- **WHEN** the email is not a valid address or a required field is empty
- **THEN** the save action is disabled or shows the field errors, and no request is sent

### Requirement: The photo is chosen, cropped and saved from the Account section

The "Account" section SHALL let the user pick an image file, crop it to a square with a circular
guide using the image cropper (capability `frontend-image-cropper`), encode the cropped result
(256 × 256 pixels, WebP, or JPEG when the browser cannot encode WebP) as a data URI and save it as
`user.avatar` through `iamUpdateMeAccount`. When the cropped photo cannot be prepared the section SHALL
show a translated message, send nothing and keep the cropper usable. It
SHALL let the user remove the current photo, which sends `user.avatar: null`. After a save or a
removal the dialog and the user menu SHALL show the new photo or the initials avatar. A file the
browser reports as a type other than PNG, JPEG or WebP SHALL be refused before cropping with a
translated message, and a server refusal of the photo SHALL show its translated error.

#### Scenario: Cropping and saving a photo

- **WHEN** the user picks a JPEG, adjusts the circular crop and confirms
- **THEN** `iamUpdateMeAccount` is called with `user.avatar` = a `data:image/webp;base64,` URI of a 256 × 256 image
- **AND** the dialog and the user menu show the new photo

#### Scenario: A browser that cannot encode WebP sends a JPEG

- **GIVEN** a browser whose canvas cannot encode WebP
- **WHEN** the user picks a photo, crops it and confirms
- **THEN** `iamUpdateMeAccount` is called with `user.avatar` = a `data:image/jpeg;base64,` URI of a 256 × 256 image, never a PNG

#### Scenario: A photo that cannot be prepared shows a message

- **WHEN** the user confirms a crop and no image can be produced from it
- **THEN** the section shows a translated message and nothing is sent
- **AND** the cropper stays open so the user can confirm again or cancel

#### Scenario: Removing the photo

- **GIVEN** the user has a photo
- **WHEN** the user removes it
- **THEN** `iamUpdateMeAccount` is called with `user.avatar: null` and the initials avatar is shown

#### Scenario: An unsupported file is refused locally

- **WHEN** the user picks a GIF or an SVG
- **THEN** the dialog shows a translated message and nothing is sent

### Requirement: The Security section changes the password and ends the session

The "Security" section SHALL ask for the current password, the new password and its repetition. The
new password SHALL show a strength indicator with its rules hint, a visibility toggle and a generator,
and SHALL satisfy the same rules the account administration form applies (at least 8 characters, a
digit, a special character, a lower-case and an upper-case letter); the repetition SHALL match the new
password. Submitting SHALL call `iamChangePasswordMeAccount(currentPassword, newPassword)`. On success
the application SHALL show a translated notice that the password changed and the user must sign in
again, close the dialog and run the sign-out flow, which ends at the login. On failure (for example
`iam.error.wrongCurrentPassword`) the dialog SHALL stay open, keep the session and show the translated
error.

#### Scenario: A successful change signs the user out

- **WHEN** the user enters the correct current password and a valid, repeated new password and submits
- **THEN** `iamChangePasswordMeAccount` is called with both passwords
- **AND** a notice is shown, the dialog closes and the application navigates to the sign-out flow

#### Scenario: A wrong current password keeps the user in the dialog

- **WHEN** the server answers with `iam.error.wrongCurrentPassword`
- **THEN** the dialog stays open, shows the translated error and the user is not signed out

#### Scenario: A weak or mismatched new password is not sent

- **WHEN** the new password breaks a rule or the repetition differs
- **THEN** the field errors are shown and no request is sent
