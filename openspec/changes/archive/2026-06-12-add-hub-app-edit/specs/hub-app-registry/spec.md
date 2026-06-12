# Delta Spec: hub-app-registry — add-hub-app-edit

## ADDED Requirements

### Requirement: Edit a registered application
The system SHALL allow an administrator with the `hub.app.update` permission to edit the mutable metadata of a registered application (name, description, url, icon, color, sort) and to toggle its `isActive` state from the application list UI.

#### Scenario: Open the edit dialog from the list
- **WHEN** the administrator opens the row actions menu of an application and selects Edit
- **THEN** the system fetches the full record by id (`shell.fetchForEdit`) and opens the dialog in edit mode with the form pre-filled, the dialog title and submit button reflecting the edit mode

#### Scenario: Update mutable metadata
- **WHEN** the administrator changes name, description, url, icon, color or sort and submits the edit form
- **THEN** the system persists the changes via `hubUpdateAppById`, shows a success toast, closes the dialog and refreshes the list

#### Scenario: Toggle isActive from the edit dialog
- **WHEN** the administrator flips the `isActive` switch in the edit dialog and submits
- **THEN** the persisted application reflects the new `isActive` value and the list shows it after refresh

#### Scenario: Edit fetch does not expose the OAuth secret
- **WHEN** the edit dialog fetches the application record
- **THEN** the GraphQL selection uses the shared `fields` fragment, which does not select `application.secret` (implements BR-HUB-APP-003)

### Requirement: code and applicationId are immutable on update
The system MUST NOT update the `code` or `applicationId` fields of a registered application through `hubUpdateAppById`, regardless of transport (REST or GraphQL): the handler strips both fields from the payload before computing the delta, and the edit form disables the `code` control (reinforces BR-HUB-APP-006, BR-HUB-APP-009, BR-HUB-APP-012).

#### Scenario: Payload containing code and applicationId is stripped
- **WHEN** an update payload arrives containing `code` and/or `applicationId` values different from the persisted ones
- **THEN** the handler removes both fields before `Obj.diff`, the persistence layer never receives them, the remaining fields are applied, and the response returns the persisted (unchanged) `code` and `applicationId`

#### Scenario: code control disabled in edit mode
- **WHEN** the form opens in edit mode
- **THEN** the `code` control is disabled, its value is excluded from the submitted form value, and the field is visually marked as non-editable

### Requirement: redirectUri is a create-only field
The edit form MUST NOT require nor display the `redirectUri` field: it is an OAuth provisioning input that only exists at registration time and is not persisted on the HubApp record.

#### Scenario: redirectUri hidden and not validated in edit mode
- **WHEN** the form opens in edit mode
- **THEN** the `redirectUri` field is not rendered, its `required` validator is not active, and a form with valid remaining fields is submittable

#### Scenario: redirectUri still required in create mode
- **WHEN** the form opens in new mode
- **THEN** the `redirectUri` field is rendered and required, preserving the registration flow unchanged
