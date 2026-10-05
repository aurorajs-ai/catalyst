## ADDED Requirements

### Requirement: The Security section manages two-factor authentication

The "Security" section SHALL show a two-factor block driven by the self-service status query, and SHALL
hide the block entirely when the backend reports the capability as unavailable. With 2FA inactive it
SHALL offer "Activate", which requests the enrollment and shows the shared enrollment component (QR code
of the `otpauth://` URI, the secret as text and a 6-digit code input); submitting a valid code SHALL call
the activation operation and then show the ten recovery codes once, with a way to copy them. With 2FA
active it SHALL show that it is active and how many recovery codes remain, SHALL offer "Regenerate
recovery codes" (asks for a TOTP code, then shows the new codes once) and SHALL offer "Deactivate" (asks
for a TOTP or recovery code) only when the forced policy is off. A server error SHALL show its translated
`iam.error.*` message and keep the block usable. Activating, regenerating or deactivating SHALL NOT end
the session. Every visible text SHALL be translated in English and Spanish.

#### Scenario: The block is hidden when the capability is off

- **GIVEN** the status query answers available `false`
- **WHEN** the user opens the Security section
- **THEN** no two-factor block is shown

#### Scenario: Activating from the profile

- **GIVEN** the capability is available and 2FA is inactive
- **WHEN** the user selects "Activate", scans the QR and submits the current code
- **THEN** the activation operation is called with that code and the ten recovery codes are shown
- **AND** after closing them the block shows 2FA as active with ten remaining codes

#### Scenario: Deactivation is not offered under the forced policy

- **GIVEN** the status query answers required `true` and enabled `true`
- **WHEN** the user opens the Security section
- **THEN** the block shows 2FA as active and offers no "Deactivate" action

#### Scenario: A wrong code shows the translated error

- **WHEN** the activation answers `iam.error.invalidTwoFactorCode`
- **THEN** the translated message reaches the user through the shared Apollo error toast (the block does not repeat it inline), the block keeps the QR visible and the session stays open
