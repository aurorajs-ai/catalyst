# oauth-browser-session Specification

## Purpose
Defines the server-side session that a browser application holds with its own backend (Backend For Frontend,
RFC 10017 §6.1): the session cookie, the custody and renewal of the tokens, the request-forgery defence, the
lifetime, the termination and the impersonation. No OAuth token reaches the browser.

## Requirements

### Requirement: No token reaches the browser

The backend SHALL keep the access token and the refresh token of a browser session, and SHALL NOT send either to the browser in a body, header, cookie, URL or socket message of the session endpoints. This applies to `local-provider` and `aurora-hub` modes. The browser SHALL receive only the session cookie and the session state.

#### Scenario: Sign-in returns no token

- **WHEN** a user completes the sign-in in either mode
- **THEN** no response that the browser receives contains an access token or a refresh token
- **AND** `localStorage`, `sessionStorage` and `document.cookie` contain no token and no session identifier

#### Scenario: Renewal is invisible to the browser

- **WHEN** the backend renews the tokens of a session during a request
- **THEN** the response carries only the result of that request

### Requirement: The session cookie is opaque and protected

The session cookie SHALL carry a random identifier of at least 256 bits with no meaning. It SHALL be `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, with no `Domain`, and its name SHALL start with `__Host-Http-` and include the application code. A local environment MAY disable `Secure` by configuration; the name then has no prefix.

#### Scenario: Cookie attributes

- **WHEN** the backend opens a session with the default configuration
- **THEN** the `Set-Cookie` header has `HttpOnly`, `Secure`, `SameSite=Strict` and `Path=/`, has no `Domain`, and the name starts with `__Host-Http-`

#### Scenario: Two applications on localhost do not share the cookie

- **WHEN** two applications with different codes run on two ports of `localhost`
- **THEN** each one reads its own cookie and neither ends the session of the other

### Requirement: The session store holds a digest of the identifier and encrypted tokens

The backend SHALL store only the SHA-256 digest of the session identifier, and SHALL store the tokens encrypted with the key pair of the application. No API SHALL expose the session rows. A row whose tokens cannot be decrypted SHALL be treated as an ended session.

#### Scenario: A database read does not give a usable session

- **WHEN** the session table is read directly
- **THEN** no column contains the cookie value, a JWT or a refresh token in clear

#### Scenario: The key pair changed

- **WHEN** a request presents a session whose tokens were encrypted with a previous key pair
- **THEN** the response is HTTP 401 and the user signs in again

### Requirement: Every sign-in creates a new session

A completed sign-in SHALL create a new session with a new identifier. If the browser presents a previous session cookie of the same application, the backend SHALL end that previous session.

#### Scenario: Session fixation

- **GIVEN** a browser that holds a session cookie with value A
- **WHEN** the user completes a sign-in
- **THEN** the cookie receives a new value B and value A no longer authenticates

### Requirement: The browser session has an absolute maximum lifetime

A session SHALL end `OAUTH_BROWSER_SESSION_TTL_SECONDS` seconds after the sign-in (default 43200, 12 hours). Activity, a token renewal and an impersonation SHALL NOT extend it. The cookie SHALL expire at the same time. This limit SHALL NOT change the lifetime of the access token, the refresh token or `hub_session`.

#### Scenario: Activity does not extend the session

- **GIVEN** a session that started 12 hours ago with the default configuration and was in use until now
- **WHEN** the browser sends a request
- **THEN** the response is HTTP 401 and the refresh token of the session is revoked at its issuer

#### Scenario: The project sets another maximum

- **WHEN** the application starts with `OAUTH_BROWSER_SESSION_TTL_SECONDS=3600`
- **THEN** new sessions end one hour after the sign-in

#### Scenario: The refresh token outlives the session

- **WHEN** a session reaches its maximum while its refresh token is valid for 29 more days
- **THEN** the session ends and the refresh token is not used again

### Requirement: The backend renews the tokens once at a time

When the access token of a session is expired or about to expire, the backend SHALL renew it before it serves the request. Concurrent requests of one session SHALL cause one refresh grant, also across several backend instances; the other requests SHALL use its result. The backend SHALL NOT hold a database transaction open during the grant.

#### Scenario: Concurrent requests renew once

- **WHEN** ten requests of one session arrive with an expired access token
- **THEN** the issuer receives one refresh grant
- **AND** the ten requests are served

#### Scenario: A request started before the renewal

- **WHEN** a request read the previous access token and another request renewed it meanwhile
- **THEN** the backend reads the session once more and serves the first request with the new token

#### Scenario: The instance that renews stops

- **WHEN** the instance that started a renewal stops before it stores the result
- **THEN** another request can start a renewal after a bounded wait

### Requirement: A failed renewal ends the session only when the issuer refuses it

If the issuer answers `invalid_grant`, the backend SHALL end the session and answer HTTP 401. If the issuer does not answer or fails, the backend SHALL answer HTTP 503 with `error: "session_unavailable"` and SHALL keep the session.

#### Scenario: The issuer refuses the refresh token

- **WHEN** the refresh grant answers `invalid_grant`
- **THEN** the session is ended, the cookie is deleted and the response is HTTP 401 `invalid_token`

#### Scenario: The hub is not available

- **WHEN** the hub does not answer the refresh grant
- **THEN** the response is HTTP 503 `session_unavailable`
- **AND** a later request of the same session succeeds when the hub answers again

### Requirement: A cookie-authenticated request proves its origin

A request authenticated by the session cookie SHALL carry the header `X-Aurora-Session`. If the request has an `Origin` header, its value SHALL be in `APP_CORS_ORIGIN`. A request that fails either check SHALL be refused with HTTP 403 before any handler runs. The navigations `GET /auth/login` and `GET /auth/logout` are exempt.

#### Scenario: Forged request from another site

- **WHEN** a page on another site makes the browser send a request with the session cookie and without the custom header
- **THEN** the response is HTTP 403 and no handler runs

#### Scenario: Origin that is not allowed

- **WHEN** a request carries the cookie, the custom header and an `Origin` that is not in `APP_CORS_ORIGIN`
- **THEN** the response is HTTP 403

#### Scenario: Same-origin read without an Origin header

- **WHEN** a request carries the cookie and the custom header and has no `Origin` header
- **THEN** the origin check does not refuse it

### Requirement: A request never runs under an identity other than its own

Each session SHALL have an identity key: a random value that changes at the start and at the end of an impersonation, and differs between sessions. `X-Aurora-Session` SHALL carry the key that the client holds. If it differs from the key of the session, the backend SHALL answer HTTP 409 with `error: "session_identity_changed"` and SHALL NOT run the request. `GET /auth/session` and `POST /auth/logout` need the header but ignore its value.

#### Scenario: Another tab started an impersonation

- **GIVEN** two tabs of one session, and one of them started an impersonation
- **WHEN** the other tab sends a mutation with the previous identity key
- **THEN** the response is HTTP 409 `session_identity_changed` and the mutation does not run

#### Scenario: Another user signed in

- **GIVEN** a tab open under user A
- **WHEN** user B signs in from another tab of the same browser and the first tab sends a request
- **THEN** the response is HTTP 409 and the request does not run as user B

#### Scenario: A renewal keeps the key

- **WHEN** the backend renews the tokens of a session
- **THEN** the identity key does not change

### Requirement: The browser reads the session state from the backend

`GET /auth/session` SHALL answer HTTP 200 with the state of the session: whether it is authenticated and, when it is, the account id, the actor account id or `null`, the identity key and the expiry time. It SHALL answer with `Cache-Control: no-store`. Without a live session it SHALL answer HTTP 200 with `isAuthenticated: false`. When a renewal that is due cannot run, it SHALL answer HTTP 503 and keep the session.

#### Scenario: Live session

- **WHEN** the frontend starts with a live session cookie
- **THEN** the response has `isAuthenticated: true`, the account id, the identity key and the expiry time, and no token

#### Scenario: No session

- **WHEN** the frontend starts with no cookie or with the cookie of an ended session
- **THEN** the response is HTTP 200 with `isAuthenticated: false`

### Requirement: Sign-out ends the session at the backend and at the issuer

`POST /auth/logout` SHALL end the session of the cookie, delete the cookie, and revoke the tokens of the session at their issuer. The revocation SHALL be best-effort: its failure SHALL NOT keep the session alive. The call SHALL succeed when there is no session.

#### Scenario: Sign-out

- **WHEN** a signed-in user signs out
- **THEN** a copy of the cookie no longer authenticates and the refresh token is revoked

#### Scenario: The issuer does not answer

- **WHEN** the revocation at the issuer fails
- **THEN** the session is ended and the response is successful

### Requirement: The backend keeps both identities during an impersonation

`POST /auth/impersonation` SHALL start an impersonation of the given account through the existing impersonation flow, with its permission check, vetoes and audit, and SHALL keep the tokens of the operator in the session. `DELETE /auth/impersonation` SHALL restore them and revoke the impersonation token. Neither SHALL return a token. An impersonated session SHALL NOT start another impersonation.

#### Scenario: Start

- **WHEN** an operator with `oAuth.credential.impersonalize` starts an impersonation
- **THEN** the session acts as the target, reports the operator as the actor and has a new identity key
- **AND** the response contains no token

#### Scenario: Refusal

- **WHEN** the impersonation flow refuses the request
- **THEN** the session keeps the identity of the operator and the same identity key, and the refusal keeps its translation key

#### Scenario: End

- **WHEN** the operator ends the impersonation
- **THEN** the session acts as the operator with a new identity key and the impersonation token is revoked

### Requirement: An expired impersonation returns to the operator without running the request

When the impersonation token of a session is expired or refused, the backend SHALL restore the identity of the operator, change the identity key and answer HTTP 409 `session_identity_changed`. It SHALL NOT run the request that found the expiry. Concurrent requests SHALL cause one restoration.

#### Scenario: Expiry during use

- **WHEN** five requests of an impersonated session arrive after the impersonation token expired
- **THEN** the session returns to the operator once
- **AND** the five requests answer HTTP 409 and none of them runs as the operator

### Requirement: The session mechanism is off without an issuer

With `OAUTH_STRATEGY=none` the backend SHALL ignore the session cookie, and the endpoints that open a session SHALL refuse the request.

#### Scenario: Strategy none

- **WHEN** a request presents a session cookie and the strategy is `none`
- **THEN** the cookie has no effect on the request
