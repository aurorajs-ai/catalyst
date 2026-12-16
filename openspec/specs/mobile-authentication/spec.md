# mobile-authentication Specification

## Purpose

Defines how a person signs in to a mobile application, how the device keeps and renews that session, and how the session ends, without any credential shipped inside the application.

## Requirements

### Requirement: Sign-in happens in the system browser
The application SHALL sign users in through the system browser with an authorization code and PKCE, and MUST NOT ask for the password in its own screens.

#### Scenario: Successful sign-in
- **WHEN** the user completes the sign-in, including the second factor when it applies
- **THEN** control returns to the application with an active session

#### Scenario: Cancelled sign-in
- **WHEN** the user closes the browser before finishing
- **THEN** the application returns to the sign-in entry point and can start again

#### Scenario: Forged callback
- **WHEN** the application receives a callback whose state does not match the pending request
- **THEN** it rejects the callback and creates no session

### Requirement: The return address depends on the environment
The application SHALL use an `https` return address on a domain associated with it in deployed environments, and MAY use an `http` loopback address only in local development, as BR-OAUTH-AUTHCODE-008 already allows.

#### Scenario: Deployed environment
- **WHEN** the user signs in on an installed application of a deployed environment
- **THEN** the operating system returns to the application without asking which application to open

#### Scenario: Local development
- **WHEN** a developer signs in against a local backend from the browser, the Android emulator or the iOS simulator
- **THEN** the backend accepts the loopback return address

#### Scenario: Deployed build with a loopback address
- **WHEN** a production build is configured with a loopback return address
- **THEN** the build fails and names the setting

### Requirement: No secret ships in the application
The application MUST identify itself as a public client, and the installable package MUST NOT contain a client secret.

#### Scenario: Token request
- **WHEN** the application redeems a code
- **THEN** it sends its client identifier and PKCE verifier and no secret

### Requirement: The session is kept in secure storage
On a device, the session tokens SHALL be stored only in the secure storage of the operating system and MUST NOT be written to web storage or logs.

#### Scenario: Restart
- **WHEN** the user closes and opens the application with a valid session
- **THEN** the application opens without a new sign-in

#### Scenario: Reinstallation
- **WHEN** the application is removed and installed again
- **THEN** it starts without a session

### Requirement: The session renews without interrupting the user
The application SHALL renew an expired access token and repeat the affected requests once. Concurrent requests MUST share a single renewal.

#### Scenario: Several expired requests
- **WHEN** several requests fail at the same time because the access token expired
- **THEN** the application renews once and all of them complete

#### Scenario: Renewal rejected
- **WHEN** the server rejects the renewal
- **THEN** the application ends the session and shows the sign-in entry point

#### Scenario: Renewal without connection
- **WHEN** the renewal fails because there is no connection
- **THEN** the application keeps the session and reports the connection failure

### Requirement: Sign-out protects shared devices
Signing out SHALL revoke the session on the server, delete the local session and end the browser session, so the next person must enter credentials.

#### Scenario: Next user on a shared device
- **WHEN** a user signs out and another person starts a sign-in on the same device
- **THEN** the sign-in page asks for credentials
