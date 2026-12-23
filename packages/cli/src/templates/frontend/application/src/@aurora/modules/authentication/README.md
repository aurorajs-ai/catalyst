# `@aurora/modules/authentication`

The frontend holds no OAuth token. Its backend is the OAuth client and keeps the tokens of a browser
session; the browser holds that session in an `HttpOnly` cookie that no script reads. Both
strategies (`local` and `authorization-code`) work the same way.

## Parts

| Part                                | Role                                                            |
| ----------------------------------- | --------------------------------------------------------------- |
| `SessionStore`                      | State of the session, in memory: what the backend answered      |
| `BrowserSessionApi`                 | The `/auth/*` endpoints of the own backend                      |
| `AuthenticationService`             | Actions of the user; abstract, with its adapters                |
| `SessionRecoveryCoordinatorService` | What the user sees when an operation fails for a session reason |
| `AUTH_GUARD`                        | The login guard of the protected routes                         |
| `sessionCallbackGuard`              | `/auth/callback` and `/callback`                                |
| `provideAuthenticatedInitializer`   | Callbacks that run each time a session starts                   |

Read state from `SessionStore` (`authenticated`, `accountId`, `actorAccountId`, `identityKey`,
`expiresAt`, `isImpersonating`). Call actions on `AuthenticationService` (`signIn`, `signOut`,
`signUp`, `forgotPassword`, `resetPassword`, `check`, `impersonate`, `stopImpersonation`). A
component that needs both injects both.

`SessionStore` MUST NOT inject a transport: the Apollo factory injects it.

## Requests

A request to the own backend that needs the session is sent with credentials and with the header
`X-Aurora-Session`, whose value is the current identity key. The backend refuses it when the key is
not the one of the session, so an operation never runs under an identity that the screen does not
show. No request carries `Authorization`. The voice socket sends the key in its handshake `auth`.

## Flow

1. The guard calls `check()`, which reads `GET /auth/session` once per page load.
2. Without a session, the browser goes to `GET /auth/login`. The route to come back to stays in
   `sessionStorage` as `redirectURL`.
3. The callback route posts `code` and `state` to `POST /auth/token`, which sets the cookie. A
   failure ends on `/callback-error` and does not start again.
4. `/sign-out` calls `signOut()` (`POST /auth/logout`) and then navigates to `GET /auth/logout`,
   which ends the session of the issuer. If the first call fails, the session can still be alive:
   the state stays, and the page says so and offers a retry.

`signIn` only creates the cookie of the issuer (`POST /o-auth/sign-in`); it changes no state.

At start, `SessionStore` deletes the `localStorage` entries `credentials` and `originCredentials`.

## Session failures

The backend renews the tokens before it runs an operation, so the client never sends an operation
again. `sessionFailureOf` classifies by status and `error` code:

| Answer                         | What happens                                                    |
| ------------------------------ | --------------------------------------------------------------- |
| 401 `invalid_token`            | State cleared, one notice, sign-in                              |
| 409 `session_identity_changed` | State read again, account reloaded, landing of the new identity |
| 503 `session_unavailable`      | One notice; the user stays where they are                       |

A channel whose refusal carries no code (the voice socket) calls `explainRefusal`, which reads the
state and answers whether the session was the reason.

When the first read of the session fails, the guard blocks the route and the notice stays until the
user acts.

Consumers reach the coordinator that serves the Apollo link through a lazy `Injector` lookup, so the
Apollo client does not depend on it at construction.
