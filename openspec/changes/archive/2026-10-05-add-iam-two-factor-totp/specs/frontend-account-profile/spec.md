## ADDED Requirements

### Requirement: The profile dialog has a two-factor section

The profile dialog SHALL offer a dedicated "2FA" section, a navigation entry beside "Account" and "Security", driven by the self-service status query, and SHALL NOT render that entry nor its content when the backend reports the capability as unavailable. The "Security" section SHALL NOT contain any two-factor control. With 2FA inactive the section SHALL offer "Activate", which requests the enrollment and shows the shared enrollment component (QR code of the `otpauth://` URI, the secret as text and a 6-digit code input); submitting a valid code SHALL call the activation operation and then show the ten recovery codes once, with a way to copy them. With 2FA active it SHALL show that it is active and how many recovery codes remain, SHALL offer "Regenerate recovery codes" (asks for a TOTP code, then shows the new codes once) and SHALL offer "Deactivate" (asks for a TOTP or recovery code) only when the forced policy is off. A server error SHALL reach the user as its translated `iam.error.*` message through the shared Apollo error toast (the section does not repeat it inline) and SHALL keep the section usable. Activating, regenerating or deactivating SHALL NOT end the session. Every visible text SHALL be translated in English and Spanish.

#### Scenario: The section is hidden when the capability is off

- **GIVEN** the status query answers available `false`
- **WHEN** the user opens the profile dialog
- **THEN** the navigation has no "2FA" entry and no two-factor content is rendered

#### Scenario: The section is a separate entry, not part of Security

- **GIVEN** the capability is available
- **WHEN** the user opens the profile dialog and selects "2FA"
- **THEN** the two-factor content is shown in its own section
- **AND** the "Security" section contains no two-factor control

#### Scenario: Activating from the profile

- **GIVEN** the capability is available and 2FA is inactive
- **WHEN** the user selects "Activate" in the "2FA" section, scans the QR and submits the current code
- **THEN** the activation operation is called with that code and the ten recovery codes are shown
- **AND** after closing them the section shows 2FA as active with ten remaining codes

#### Scenario: Deactivation is not offered under the forced policy

- **GIVEN** the status query answers required `true` and enabled `true`
- **WHEN** the user opens the "2FA" section
- **THEN** the section shows 2FA as active and offers no "Deactivate" action

#### Scenario: A wrong code shows the translated error

- **WHEN** the activation answers `iam.error.invalidTwoFactorCode`
- **THEN** the translated message reaches the user through the shared Apollo error toast (the section does not repeat it inline), the section keeps the QR visible and the session stays open
