# Spec Delta

## ADDED Requirements

### Requirement: The sign-in form names the host requesting a CIMD authorization

When the safe `continue` URL is an authorize request whose `client_id` is an `https` URL, the sign-in form
SHALL show a translated notice naming that URL's host (for example "Access requested by claude.ai"). The host
SHALL be read from the `client_id` only; no name from the client's metadata document SHALL be shown. For any
other `continue`, no notice SHALL be shown.

#### Scenario: CIMD authorization
- **WHEN** the sign-in page opens with a safe `continue` whose `client_id` is `https://claude.ai/<path>`
- **THEN** the form shows the translated notice with the host `claude.ai`

#### Scenario: SPA authorization
- **WHEN** the sign-in page opens with a safe `continue` whose `client_id` is `aurora`
- **THEN** no host notice is shown

#### Scenario: Notice text is translated
- **WHEN** the panel language is Spanish
- **THEN** the notice comes from the `auth` translation scope, with the host interpolated, and no hardcoded string
