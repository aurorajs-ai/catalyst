# Spec Delta

## MODIFIED Requirements

### Requirement: The voice socket authenticates the handshake like the dashboard socket

The voice socket SHALL accept a connection with one of two credentials: an access token given in the
handshake auth or in the `Authorization: Bearer` header, or the cookie of a live browser session. A missing,
invalid, expired or revoked credential SHALL be refused with `unauthorized`. The cookie is an ambient
credential, so a handshake that uses it SHALL also carry an `Origin` in `APP_CORS_ORIGIN` and the current
identity key in the handshake auth; otherwise it SHALL be refused with `unauthorized`. A handshake with a
token does not depend on an origin check. The backend renews the tokens of the session before it decides; when it cannot renew them, it SHALL refuse the
handshake with `unauthorized` and keep the session.

#### Scenario: No token

- **WHEN** a client connects without a token and without a session cookie
- **THEN** the handshake is refused with `unauthorized`

#### Scenario: Expired token on the client

- **WHEN** the chat opens a voice session after the access token of the browser session expired while the user was idle
- **THEN** the backend renews it and the connection is accepted at the first attempt

#### Scenario: Revoked token

- **WHEN** a client connects with a token that was revoked or with the cookie of an ended session
- **THEN** the handshake is refused with `unauthorized`

#### Scenario: Handshake from another site

- **WHEN** a page on another site opens the socket and the browser sends the session cookie
- **THEN** the handshake is refused with `unauthorized`, also when it has no `Origin` header

### Requirement: Every voice message re-checks the token, the permission and the voice switches

Every message received on an open session SHALL re-assert that the credential of the handshake is still live and the
account still holds `tools.assistant.ask`, and that `tools.assistant.isEnabled` plus at least one mode key
are still `true`. For a browser session, live means that the session did not end and keeps the identity key of
the handshake; a renewal of its tokens does not end the voice session. When the credential or the permission check fails, the server SHALL emit `voice:session-ended`
with reason `unauthorized` and disconnect; when the switches are off, or the tokens of the
browser session cannot be renewed at that moment, with reason `unavailable`. In both
cases it SHALL process nothing of that message.

#### Scenario: Token revoked mid-session

- **WHEN** the token is revoked while a session is open and the client sends a phrase
- **THEN** the server emits `voice:session-ended` with reason `unauthorized`, disconnects and calls no speech provider and no model

#### Scenario: Permission removed mid-session

- **WHEN** the account loses `tools.assistant.ask` while a session is open and the client sends a message
- **THEN** the session ends with reason `unauthorized`

#### Scenario: Voice switched off mid-session

- **WHEN** `tools.assistant.isEnabled` or both mode keys are turned off while a session is open and the client sends a phrase
- **THEN** the server emits `voice:session-ended` with reason `unavailable`, disconnects and calls no speech provider and no model

#### Scenario: Token renewed mid-session

- **WHEN** the backend renews the tokens of the browser session while a voice session is open
- **THEN** the next voice message is processed

#### Scenario: Identity changed mid-session

- **WHEN** the browser session starts or ends an impersonation while a voice session is open and the client sends a phrase
- **THEN** the voice session ends with reason `unauthorized` and nothing of that message is processed
