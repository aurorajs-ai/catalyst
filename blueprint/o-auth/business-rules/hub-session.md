---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/hub-session
last_updated: 2026-10-05
keywords:
  - logout
  - cierre de sesión
  - hub session
  - hub_session
  - RP-initiated logout
  - logout iniciado por RP
  - front-channel logout
  - post_logout_redirect_uri
  - same-origin
  - mismo origen
  - open redirect
  - redirección abierta
  - cookie httpOnly
  - clearCookie
  - sign-in
  - login CSRF
  - punto de convergencia
  - segundo factor
  - two-factor
  - 2FA
  - reto de inicio de sesión
  - sign-in challenge
  - loopback
paths:
  - backend/src/@app/o-auth/flows/application/session/**
  - backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts
  - backend/src/@api/authorization-code/controllers/**
  - frontend/src/app/domains/auth/sign-out/**
  - backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.ts
  - backend/src/@app/o-auth/flows/application/sign-in/**
  - backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.ts
  - backend/src/@app/o-auth/shared/functions/o-auth-assert-allowed-origin.function.ts
  - backend/src/@api/o-auth/flows/controllers/o-auth-*two-factor*.ts
  - backend/src/@bridges/o-auth/second-factor/**
  - backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.ts
  - frontend/src/app/domains/auth/sign-in/**
  - backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.ts
---

# Reglas de Hub Session

> **Glosario**:
>
> - **hub_session**: cookie `httpOnly` (JWT RS256, ~8h) que el hub emite para asertar la cuenta autenticada. Es la prueba de sesión que `GET /authorize` lee para emitir códigos sin re-pedir credenciales. Al ser `httpOnly`, solo el backend puede borrarla.
> - **RP-initiated logout** (logout iniciado por el *relying party*): el satélite inicia el cierre de sesión; el navegador navega (top-level) a un endpoint del hub que borra `hub_session` y vuelve al satélite. Variante *front-channel* del logout OIDC.
> - **BFF-redirect**: el frontend del satélite navega a su propio origen (`/auth/login`, `/auth/logout`) y el BFF redirige al hub; la URL del hub nunca llega al navegador (simétrico entre login y logout).
> - **post_logout_redirect_uri**: destino al que el hub devuelve el navegador tras borrar la sesión.

---

## BR-OAUTH-HUBSESSION-001 — El logout RP-initiated termina la sesión del hub

| Campo     | Valor                                                                         |
| --------- | ----------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                      |
| Severidad | `blocking`                                                                    |
| Origen    | openspec/changes/archive/2026-06-09-add-rp-initiated-hub-logout/proposal.md   |

### Enunciado

El logout termina la sesión del hub borrando la cookie `hub_session` en el dominio del hub mediante `GET /api/o-auth/logout`. El borrado es **incondicional e idempotente** y reproduce exactamente los atributos del seteo (`httpOnly`, `secure`, `sameSite`, `domain`, `path`) para que el navegador la descarte. Tras el logout, navegar a una ruta protegida **no re-autentica silenciosamente**: `GET /authorize` trata la ausencia de un `hub_session` válido como no autenticado. Como la cookie es `httpOnly`, solo el backend puede borrarla; el frontend del satélite la alcanza vía BFF-redirect (navega a su propio `/auth/logout`, que redirige al hub), nunca con `fetch`.

### Casos exhaustivos

| # | Situación                                            | Resultado                                                        |
| - | ---------------------------------------------------- | ---------------------------------------------------------------- |
| 1 | logout con `hub_session` presente                    | cookie borrada (`Set-Cookie` de expiración, atributos coincidentes) + 302 al destino |
| 2 | logout sin `hub_session` (o inválido)                | borrado incondicional + 302 (idempotente, sin error)             |
| 3 | navegar a `GET /authorize` tras el logout (sin otra sesión) | no autenticado: no hay re-auth por una cookie superviviente |

### Implementa

- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts` — `GET /api/o-auth/logout`: borra la cookie incondicionalmente y redirige.
- `backend/src/@app/o-auth/flows/application/session/o-auth-hub-session.service.ts:72-80` — `clearSessionCookie`: `res.clearCookie` con los mismos atributos que `createSessionCookie`.
- `backend/src/@api/authorization-code/controllers/auth.controller.ts` — `GET /auth/logout` (BFF-redirect al hub) + `POST /auth/logout` (revocación best-effort del refresh token en el hub).
- `frontend/src/app/domains/auth/sign-out/sign-out.component.ts` — para `AUTHORIZATION_CODE`: revoca → limpia estado local → navega (top-level) a su propio `/auth/logout`.

### Tests

- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.spec.ts`
- `backend/src/@api/authorization-code/controllers/auth.controller.spec.ts`
- `frontend/src/app/domains/auth/sign-out/sign-out.component.spec.ts`

---

### Derogación

Derogada el 2026-10-01 a partir del cambio archivado `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-OAUTH-HUBSESSION-002 — Validación same-origin de `post_logout_redirect_uri` (anti open-redirect)

| Campo     | Valor                                                                         |
| --------- | ----------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                      |
| Severidad | `blocking`                                                                    |
| Origen    | openspec/changes/archive/2026-06-09-add-rp-initiated-hub-logout/proposal.md   |

### Enunciado

El destino post-logout (`post_logout_redirect_uri`) se valida por **mismo origen** contra el `redirect` registrado del `OAuthClient`: ambos deben ser URLs absolutas `http(s)` y solo se acepta si el origen (esquema + host + puerto) coincide. Un destino en otro origen se rechaza con **400 sin redirigir** a él; un valor no absoluto se rechaza con 400 (nunca un `TypeError`/500). Se usa criterio same-origin —y no el match exacto que `GET /authorize` aplica al `redirect_uri`— porque `OAuthClient.redirect` es de valor único y aloja el callback de login (`/callback`), de modo que el destino de logout (`/signed-out`) comparte origen pero difiere en el path.

### Casos exhaustivos

| # | `post_logout_redirect_uri` frente al `redirect` registrado | Resultado                       |
| - | ---------------------------------------------------------- | ------------------------------- |
| 1 | mismo origen, distinto path (registrado `…/callback`, pedido `…/signed-out`) | aceptado → 302 (con `state` si se aporta) |
| 2 | origen distinto al registrado                              | 400, no se redirige al destino  |
| 3 | no absoluto (relativo o esquema no `http(s)`)              | 400 (sin `TypeError`/500)       |

### Implementa

- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts` — guard de URL absoluta sobre el destino pedido y el `redirect` registrado, seguido de la comparación de `origin`. Resuelve el cliente con el helper compartido `oAuthResolveApplicationClientWithoutSecret` (la misma fuente de verdad que `/authorize`).

### Tests

- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.spec.ts` — `describe('same-origin validation of post_logout_redirect_uri')`.

### Reglas relacionadas

- Extiende el principio anti-open-redirect de `BR-OAUTH-AUTHCODE-005` (match exacto en `/authorize`) al destino post-logout con criterio **same-origin**, menos estricto porque el destino post-logout no recibe código ni token.

---

### Derogación

Derogada el 2026-10-02 a partir del cambio archivado `openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-OAUTH-HUBSESSION-003 — El logout revoca la fila de sesión y borra la cookie; `/authorize` exige fila viva (sucesora de BR-OAUTH-HUBSESSION-001)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

Sucesora de **BR-OAUTH-HUBSESSION-001**. Cada sesión del hub tiene una fila `o_auth_session` cuyo id es el claim `jti` de la cookie `hub_session` (cabecera `typ: hub-session+jwt`). `GET /o-auth/logout` revoca esa fila y además borra la cookie de forma incondicional e idempotente. `GET /o-auth/authorize` solo trata la sesión como autenticada si la cookie verifica **y** la fila existe, no está revocada ni caducada y es de la misma cuenta; una cookie copiada antes del logout deja de autorizar. El hub lee la fila en cada llamada, sin caché.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | Logout con cookie válida y fila viva | Fila revocada, cookie borrada (atributos del seteo) y 302 al destino |
| 2 | Logout con cookie ausente, inválida o de fila ya revocada o inexistente | Sin error: la cookie se borra igualmente y hay 302 |
| 3 | `/authorize` con cookie válida y fila viva | Cuenta autenticada; se emite el código sin pedir credenciales |
| 4 | `/authorize` con cookie copiada antes del logout (fila revocada) | No autenticado |
| 5 | `/authorize` con fila caducada, inexistente o de otra cuenta que la de la cookie | No autenticado |
| 6 | `/authorize` con cookie de firma o `typ` inválidos (por ejemplo un access token) | No autenticado |
| 7 | Desactivación de cuenta o cambio de contraseña | Todas las filas de sesión de la cuenta quedan revocadas (**BR-IAM-ACCOUNT-006**) |

### Implementa

- `backend/src/@app/o-auth/flows/application/session/o-auth-hub-session.service.ts`:151 `findLiveSession` y :174 `revokeSessionByCookie`.
- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts`:63-67 — revoca la fila y limpia la cookie.
- `backend/src/@api/o-auth/flows/controllers/o-auth-authorize.controller.ts`:58 — la cuenta autenticada sale de `findLiveSession`.
- `backend/src/@app/o-auth/shared/services/token-retention.service.ts` — purga de sesiones caducadas (`OAUTH_SESSION_RETENTION_DAYS`, 7 por defecto).

### Tests

- `backend/src/@app/o-auth/flows/application/session/o-auth-hub-session.service.spec.ts`
- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.spec.ts`
- `backend/src/@api/o-auth/flows/controllers/o-auth-authorize.controller.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'revokes the session row, so a copied cookie no longer authorizes'

### Reglas relacionadas

- **BR-OAUTH-HUBSESSION-001** — regla derogada que esta sucede.
- **BR-OAUTH-HUBSESSION-002** — validación del destino del logout, sin cambios.
- **BR-OAUTH-HUBSESSION-004** y **BR-OAUTH-HUBSESSION-005** — condiciones para crear la sesión.

---

## BR-OAUTH-HUBSESSION-004 — `POST /o-auth/session` exige un `Origin` permitido (anti login CSRF)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

`POST /o-auth/session` es el único endpoint que fija la cookie `hub_session`; su protección frente a *login CSRF* (que otro sitio haga iniciar sesión al navegador de la víctima con una cuenta ajena) es una única comprobación: la cabecera `Origin` debe estar en la lista permitida. La lista sale de `APP_CORS_ORIGIN` (separada por comas); si la variable no está definida, el único origen permitido es el del propio backend. Una petición sin `Origin` se rechaza con 403 y no fija cookie. La comprobación va antes de cualquier validación del token.

### Casos exhaustivos

| # | `Origin` de la petición | `APP_CORS_ORIGIN` | Resultado |
| - | --- | --- | --- |
| 1 | Presente y en la lista | Definida | Continúa con la validación del token |
| 2 | Presente y fuera de la lista | Definida | 403 `access_denied`; sin cookie |
| 3 | Ausente | Definida o no | 403 `access_denied`; sin cookie |
| 4 | Igual al origen del propio backend | No definida | Continúa con la validación del token |
| 5 | Distinto del origen del propio backend | No definida | 403 `access_denied`; sin cookie |

### Implementa

- `o-auth-session.controller.ts`:55-69 (eliminado por `2026-10-02-spa-public-client-pkce-login`) — comprobación y 403.
- `backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.ts` — función pura de decisión.

### Tests

- `backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.spec.ts`
- `backend/src/@api/o-auth/flows/controllers/o-auth-session.controller.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'refuses a foreign Origin and a missing Origin with 403 and sets no cookie'

### Reglas relacionadas

- **BR-OAUTH-HUBSESSION-005** — segunda condición para crear la sesión.

---

### Derogación

Derogada el 2026-10-02 a partir del cambio archivado `openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-OAUTH-HUBSESSION-005 — Un token con `act` no puede crear una hub_session

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

Una sesión del hub dura horas; un token de impersonación (con claim `act`) es de TTL corto y no renovable. `POST /o-auth/session` rechaza con 401 `invalid_token` cualquier access token con `act`, aunque venga de un `Origin` permitido, para que una impersonación no se convierta en una sesión larga. Además exige un access token firmado con `typ: at+jwt` cuya fila esté viva y sea de la misma cuenta; la sesión se crea para esa cuenta.

### Casos exhaustivos

| # | Access token presentado | Resultado |
| - | --- | --- |
| 1 | Sin `act`, fila viva, cuenta activa | 204; fila `o_auth_session` nueva y cookie `hub_session` con `jti` = id de la fila |
| 2 | Con `act` (impersonación) | 401 `invalid_token`; sin fila ni cookie |
| 3 | Fila revocada, caducada o inexistente | 401 `invalid_token` |
| 4 | Firma o `typ` inválidos | 401 `invalid_token` |
| 5 | Ausente | 401 `missing_token` |

### Implementa

- `o-auth-session.controller.ts`:80-97 (eliminado por `2026-10-02-spa-public-client-pkce-login`) — `actorId !== null` o token no vivo lanzan 401.
- `backend/src/@app/o-auth/flows/application/session/o-auth-hub-session.service.ts`:103-132 — `verifyAccessToken`, `isAccessTokenLive` y `createSession`.

### Tests

- `backend/src/@api/o-auth/flows/controllers/o-auth-session.controller.spec.ts`
- `backend/src/@app/o-auth/flows/application/session/o-auth-hub-session.service.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'refuses an impersonation token (it carries act) even from an allowed Origin'

### Reglas relacionadas

- **BR-OAUTH-CREDENTIAL-004** — el token de impersonación es solo access token y de TTL corto.
- **BR-OAUTH-HUBSESSION-004** — comprobación de `Origin` previa.

### Derogación

Derogada el 2026-10-02 a partir del cambio archivado `openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-OAUTH-HUBSESSION-006 — Validación same-origin de `post_logout_redirect_uri`, ignorando solo el puerto en redirects loopback `http` (sucesora de BR-OAUTH-HUBSESSION-002)

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                       |
| Severidad | `blocking`                                                                                     |
| Origen    | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/proposal.md                   |

### Enunciado

El destino post-logout (`post_logout_redirect_uri`) se valida por **mismo origen** contra el `redirect` registrado del `OAuthClient`: ambos deben ser URLs absolutas `http(s)` y solo se acepta si el origen (esquema + host + puerto) coincide, con una excepción: si el registrado es una URL `http` de loopback (`localhost`, `127.0.0.1`, `[::1]`), se ignora **solo el puerto** (RFC 8252 §7.3), de modo que el SPA de cada worktree (`4200+N`) comparte el registro hecho para `:4200`. Un destino en otro origen se rechaza con **400 sin redirigir** a él; un valor no absoluto se rechaza con 400 (nunca un `TypeError`/500). Se usa criterio same-origin y no el match exacto de `/authorize` porque `OAuthClient.redirect` es de valor único y aloja el callback de login, mientras el destino de logout comparte origen pero difiere en la ruta.

### Casos exhaustivos

| #  | `post_logout_redirect_uri` frente al `redirect` registrado | Resultado |
| -- | ---------------------------------------------------------- | --------- |
| 1  | Mismo origen, distinta ruta (registrado `…/auth/callback`, pedido `…/signed-out`) | Aceptado: 302 (con `state` si se aporta) |
| 2  | Origen distinto | 400, no se redirige al destino |
| 3  | No absoluto (relativo o esquema distinto de `http(s)`), o registrado no absoluto | 400 (sin `TypeError`/500) |
| 4  | Registro `http` loopback; el pedido difiere solo en el puerto | Aceptado |
| 5  | Registro `http` loopback; el pedido difiere en host o en esquema | 400 |
| 6  | Registro `https` en loopback, o `http` en un host que no es loopback, con otro puerto | 400: el puerto nunca se relaja |
| 7  | Registrado o pedido vacío | 400 |

### Implementa

- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts:87` — registrado o pedido vacío: 400.
- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts:97` — el registrado debe ser absoluto `http(s)`; `:106` el pedido también.
- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts:121` — `oAuthRedirectOriginMatches(registeredRedirect, postLogoutRedirectUri)`; fallo es 400.
- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts:77` — resuelve el cliente con `oAuthResolveApplicationClientWithoutSecret`, la misma fuente de verdad que `/authorize`.
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.ts:61` — `oAuthRedirectOriginMatches`: mismo `origin`, o registro `http` loopback con mismo esquema y host.

### Tests

- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.spec.ts:'accepts another port on an http loopback registration (RFC 8252 §7.3, worktree SPAs)'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.spec.ts:'still rejects another host on a loopback registration'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.spec.ts:'does not relax the port of a non-loopback registration'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'accepts the same origin on any path'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'rejects another origin'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'ignores only the port for an http loopback registration (RFC 8252 §7.3)'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'still rejects a different scheme or host for a loopback registration'`
- `backend/src/@app/o-auth/shared/functions/o-auth-redirect-uri-matches.function.spec.ts:'never relaxes the port of a non-loopback http registration'`

### Reglas relacionadas

- **BR-OAUTH-HUBSESSION-002** — derogada. Conserva el criterio same-origin, las guardas de URL absoluta y el 400 sin redirigir; gana la excepción de puerto loopback.
- **BR-OAUTH-AUTHCODE-006** — gemela para `/authorize`: igualdad exacta con la misma excepción de puerto.
- **BR-OAUTH-HUBSESSION-003** — el logout revoca la fila de sesión y borra la cookie antes de validar el destino; esta regla solo decide a dónde se redirige.

---

## BR-OAUTH-HUBSESSION-007 — `POST /o-auth/sign-in` exige un `Origin` permitido (anti login CSRF) (sucesora de BR-OAUTH-HUBSESSION-004)

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                       |
| Severidad | `blocking`                                                                                     |
| Origen    | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/proposal.md                   |

### Enunciado

`POST /o-auth/sign-in` es el endpoint que fija la cookie `hub_session`; su protección frente a *login CSRF* (que otro sitio haga iniciar sesión al navegador de la víctima) es una única comprobación: la cabecera `Origin` debe coincidir exactamente con una entrada de la lista permitida. La lista sale de `APP_CORS_ORIGIN` (separada por comas); si la variable no está definida o está vacía, el único origen permitido es el del propio backend. Una petición sin `Origin` se rechaza con 403 `access_denied` y no fija cookie. La comprobación va antes que cualquier otra cosa: no se verifican credenciales ni se escribe fila alguna.

### Casos exhaustivos

| # | `Origin` de la petición | `APP_CORS_ORIGIN` | Resultado |
| - | ----------------------- | ----------------- | --------- |
| 1 | Presente y coincide exactamente con una entrada | Definida | Continúa con la verificación de credenciales |
| 2 | Presente y fuera de la lista (incluida coincidencia por prefijo o subcadena) | Definida | 403 `access_denied`; sin cookie, sin fila, sin llamar al verificador |
| 3 | Ausente o vacío | Definida o no | 403 `access_denied`; sin cookie |
| 4 | Igual al origen del propio backend | No definida o vacía | Continúa con la verificación |
| 5 | Distinto del origen del propio backend | No definida o vacía | 403 `access_denied`; sin cookie |
| 6 | Igual al origen del propio backend | Definida y sin esa entrada | 403 `access_denied`: con lista definida el origen propio no se admite por defecto |

### Implementa

- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.ts:39` — llama a `oAuthAssertAllowedOrigin` con `APP_CORS_ORIGIN` antes de llamar al handler; el 403 `access_denied` sale de esa función.
- `backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.ts:8` — función pura de decisión: `Origin` ausente nunca se admite; lista no vacía exige coincidencia exacta; lista ausente o vacía exige el origen propio.
- `backend/src/@app/o-auth/shared/functions/o-auth-assert-allowed-origin.function.ts:9` — comprobación común a los cuatro controladores que pueden crear sesión: calcula el origen propio y lanza el 403 `access_denied`.
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.ts:41` — solo se ejecuta tras superar el control de origen.

### Tests

- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.spec.ts:'rejects a foreign Origin with 403 access_denied and never calls the handler'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.spec.ts:'rejects a missing Origin with 403 and never calls the handler'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.spec.ts:'falls back to the backend own origin when APP_CORS_ORIGIN is unset'`
- `backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.spec.ts:'allows an origin that exactly matches one entry of the allowlist'`
- `backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.spec.ts:'does not match by prefix or by substring'`
- `backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.spec.ts:'does not allow the own origin when an allowlist is set and omits it'`
- `backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.spec.ts:'treats an empty allowlist as unset'`
- `backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.spec.ts:'rejects an absent or empty origin whatever the allowlist'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'refuses a foreign Origin and a missing Origin with 403 and sets no cookie'`

### Reglas relacionadas

- **BR-OAUTH-HUBSESSION-004** — derogada. Conserva la lista permitida, el rechazo sin `Origin` y el orden (antes de todo); cambia el sujeto: `POST /o-auth/session` ya no existe y el control se aplica a `POST /o-auth/sign-in`.
- **BR-OAUTH-HUBSESSION-008** — derogada; lo que ocurre tras superar el control lo cubre su sucesora **BR-OAUTH-HUBSESSION-009**: verificar el factor (contraseña o segundo factor) y crear la sesión en el punto de convergencia.
- **BR-OAUTH-HUBSESSION-009** — el mismo control de `Origin` guarda los tres endpoints del segundo factor (`POST /o-auth/sign-in/two-factor`, `.../two-factor/enrollment` y `.../two-factor/enrollment/confirmation`), que también fijan la cookie o entregan el secreto; se evalúa primero, antes de mirar reto, código o credencial. Extensión sin cambio de ningún caso de esta tabla.
- **BR-IAM-USER-003** y **BR-IAM-USER-004** — el verificador de credenciales que el handler reutiliza (bloqueo y tiempo igualado).

---

## BR-OAUTH-HUBSESSION-008 — Toda hub_session nace en un único punto de convergencia tras verificar un factor de login, sin emitir tokens

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                       |
| Severidad | `blocking`                                                                                     |
| Origen    | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/proposal.md                   |

### Enunciado

Toda fila `o_auth_session` se crea desde un único punto de entrada de aplicación, `OAuthCompleteSignInService`, que recibe un `accountId` ya verificado; ningún otro código llama a `OAuthHubSessionService.createSession`. Hoy el único factor es usuario y contraseña (`POST /o-auth/sign-in`, verificado por el puerto `CREDENTIAL_VERIFIER`); cualquier factor futuro (segundo factor, enlace mágico, callback SSO recibido por el backend) debe verificar su propia prueba y llamar al mismo punto. Iniciar sesión no emite ningún token ni escribe ninguna fila `OAuthCredential`: una sesión no es un grant. Ningún endpoint crea una sesión a partir de un access token, de modo que una impersonación (token con `act`) no puede convertirse en una sesión larga.

### Diagrama de cascada

```
POST /o-auth/sign-in { username, password }
  │
  ▼ control de Origin (BR-OAUTH-HUBSESSION-007)
  │
  ▼ OAuthSignInHandler
  │   username/password vacíos → invalid_request
  │   CREDENTIAL_VERIFIER.verify() → null → invalid_grant (misma respuesta para todo fallo)
  │
  ▼ verificado: accountId
  │
  ▼ OAuthCompleteSignInService.main(accountId)        ← ÚNICO llamador
  │
  ▼ OAuthHubSessionService.createSession(accountId)
  │   → fila o_auth_session (id, account_id, expires_at)
  ▼
  controller: cookie hub_session (jti = id de la fila) + 204, sin tokens
  │
  ▼ GET /o-auth/authorize encuentra la sesión → código → POST /o-auth/token
```

### Casos exhaustivos

| #  | Petición a `POST /o-auth/sign-in` | Resultado |
| -- | --------------------------------- | --------- |
| 1  | Credenciales correctas de una cuenta activa y sin bloqueo | 204; una fila `o_auth_session` nueva; cookie `hub_session` `httpOnly` con `jti` = id de la fila; cuerpo vacío |
| 2  | Credenciales correctas | No se escribe ninguna fila en `o_auth_access_token`, `o_auth_refresh_token` ni `o_auth_credential` |
| 3  | Usuario inexistente o contraseña errónea | 400 `invalid_grant`; sin cookie ni fila |
| 4  | Cuenta inactiva | 400 `invalid_grant`, idéntico al caso 3 |
| 5  | Cuenta bloqueada por intentos fallidos | 400 `invalid_grant`, idéntico al caso 3 |
| 6  | `username` o `password` ausente, vacío o no string | 400 `invalid_request` antes de verificar nada |
| 7  | La creación de la fila falla | El error se propaga: sin sesión no hay inicio de sesión (el controlador no llega a fijar la cookie) |
| 8  | Más peticiones por IP que `THROTTLE_OAUTH_SIGN_IN_LIMIT` (por defecto 5) en `THROTTLE_OAUTH_SIGN_IN_TTL_MS` (por defecto 60000) | 429 antes de llegar al verificador |
| 9  | Un access token (con o sin `act`) como prueba de sesión | No existe endpoint que lo acepte |

### Implementa

- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.ts:53` — llama al handler y, con el resultado, fija la cookie (`:64`) y responde 204 (`:65`); `Cache-Control: no-store` en `:61`.
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.ts:31` — `ThrottlerGuard` con presupuesto propio.
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.ts:33` — `invalid_request` ante campos vacíos; `:35` verificación por `CREDENTIAL_VERIFIER`; `:36` `invalid_grant` ante `null`.
- `backend/src/@app/o-auth/flows/application/sign-in/services/o-auth-complete-sign-in.service.ts:20` — punto de convergencia; único llamador de producción de `createSession` (ningún test ni lint impide un segundo).
- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts:60` — la cuenta inactiva o bloqueada queda fuera: la comprobación de actividad vive en el verificador, no en el punto de convergencia.
- `backend/src/@app/o-auth/flows/application/session/o-auth-hub-session.service.ts:104` — `createSession`: inserta la fila con su caducidad, que es la fuente única de la duración.
- `backend/src/@bridges/iam/user/adapters/iam-credential-verifier.adapter.ts:9` — adaptador IAM del puerto `CREDENTIAL_VERIFIER`.

### Tests

- `backend/src/@app/o-auth/flows/application/sign-in/services/o-auth-complete-sign-in.service.spec.ts:'creates exactly one session for the verified account id'`
- `backend/src/@app/o-auth/flows/application/sign-in/services/o-auth-complete-sign-in.service.spec.ts:'lets a session creation failure propagate: no session means no sign-in'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.spec.ts:'throws InvalidGrantError when the verifier returns null (unknown user, wrong password, inactive or locked account)'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.spec.ts:'calls the convergence service once with the verified account id'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.spec.ts:'answers 204 with Cache-Control: no-store and Pragma: no-cache and no body'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.spec.ts:'signs the hub_session cookie with the session row id and the stored expiry'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.spec.ts:'reads its budget from THROTTLE_OAUTH_SIGN_IN_LIMIT and THROTTLE_OAUTH_SIGN_IN_TTL_MS'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'creates the hub session and issues no token'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'locks the account after the configured failures and answers the same body as a wrong password'`

### Reglas relacionadas

- **BR-OAUTH-HUBSESSION-007** — control de `Origin` previo a todo.
- **BR-OAUTH-HUBSESSION-003** — el logout revoca la fila; `/authorize` exige fila viva.
- **BR-OAUTH-HUBSESSION-004** y **BR-OAUTH-HUBSESSION-005** — derogadas; `POST /o-auth/session` y el rechazo de tokens con `act` desaparecen con el endpoint, y la garantía de fondo (una impersonación no crea sesión) se sostiene porque crear una sesión exige las credenciales propias de la cuenta.
- **BR-IAM-USER-003** y **BR-IAM-USER-004** — bloqueo e igualación de tiempo del verificador reutilizado.
- **BR-OAUTH-ACCESSTOKEN-006** — la cuenta inactiva tampoco obtiene sesión.
- **BR-OAUTH-CREDENTIAL-004** — el token de impersonación es solo access token y de TTL corto.

### Derogación

Derogada el 2026-10-05 a partir del cambio archivado `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-OAUTH-HUBSESSION-009 — La sesión de un usuario con 2FA nace en el punto de convergencia solo tras verificar su código con un reto de un solo uso y vida corta (sucesora de BR-OAUTH-HUBSESSION-008)

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/proposal.md`                               |
| Trigger en | o-auth/hub-session — `POST /o-auth/sign-in`, `/sign-in/two-factor`, `/sign-in/two-factor/enrollment` y `/sign-in/two-factor/enrollment/confirmation` |
| Efecto en  | iam/user — reto, contadores, último paso y códigos de recuperación (por el puerto `OAUTH_SECOND_FACTOR`) |

Severidad `blocking`: es el punto donde nace la sesión; una sesión sin factor verificado es un bypass de autenticación.

### Enunciado

Toda fila `o_auth_session` sigue naciendo en un único punto de entrada, `OAuthCompleteSignInService`, con
un `accountId` ya verificado, y sin emitir tokens. Si tras la contraseña el usuario necesita un segundo
factor (2FA activo, o alta forzada por la política, con la capacidad encendida), `POST /o-auth/sign-in` no
crea sesión: responde 200 `{ step, challenge }` sin cookie. La sesión se crea solo cuando el segundo paso
(`sign-in/two-factor` con código o código de recuperación, o la confirmación del alta forzada) verifica la
prueba contra un reto de un solo uso y 10 minutos a través del puerto `OAUTH_SECOND_FACTOR`; los cuatro
endpoints comparten el control de `Origin` (BR-OAUTH-HUBSESSION-007), el presupuesto de throttling y la
respuesta no enumerante de la regla anterior.

### Diagrama de cascada

```
POST /o-auth/sign-in { username, password }
  │
  ▼ control de Origin (BR-OAUTH-HUBSESSION-007)  → 403 sin tocar nada
  ▼ OAuthSignInHandler: CREDENTIAL_VERIFIER.verify → null → invalid_grant (idéntico para todo fallo)
  ▼ OAUTH_SECOND_FACTOR.begin(accountId)
  │     'none'                → OAuthCompleteSignInService → fila + cookie → 204
  │     'totp' | 'enroll'     → 200 { step, challenge }   (sin cookie, sin fila)
  │
POST /o-auth/sign-in/two-factor { challenge, code | recoveryCode }
  ▼ Origin primero → OAUTH_SECOND_FACTOR.verify  (reto vivo + código + bloqueo; una transacción en IAM)
  │     accepted              → OAuthCompleteSignInService → fila + cookie → 204
  │     invalid-code | locked | invalid-challenge → 400, sin cookie ni fila
  │
POST .../enrollment/confirmation { challenge, code }
  ▼ OAUTH_SECOND_FACTOR.confirmEnrollment → accepted → convergencia → 200 { recoveryCodes } + cookie
```

### Casos exhaustivos

| # | Petición | Situación | Resultado |
| - | -------- | --------- | --------- |
| 1 | `POST /o-auth/sign-in` | Credenciales correctas, usuario sin necesidad de segundo factor (sin 2FA, capacidad apagada o sin política) | 204, una fila `o_auth_session` nueva y cookie `hub_session` `httpOnly`, `Cache-Control: no-store`; sin tokens |
| 2 | `POST /o-auth/sign-in` | Credenciales correctas, 2FA activo y capacidad encendida | 200 `{ step: 'totp', challenge }` con `no-store`; sin cookie ni fila; sin tokens |
| 3 | `POST /o-auth/sign-in` | Credenciales correctas, USER sin 2FA, política obligatoria | 200 `{ step: 'enroll', challenge }`; sin cookie ni fila |
| 4 | `POST /o-auth/sign-in` | Usuario inexistente, contraseña errónea, cuenta inactiva o bloqueada | 400 `invalid_grant` idéntico en todos; sin cookie, fila ni reto |
| 5 | `POST /o-auth/sign-in` | `username` o `password` ausente, vacío o no cadena | 400 `invalid_request` antes de verificar nada |
| 6 | `POST /sign-in/two-factor` | Reto vivo y código TOTP válido | 204, cookie y exactamente una fila para la cuenta del reto; el reto se consume |
| 7 | `POST /sign-in/two-factor` | Reto vivo y código de recuperación sin usar | 204 y cookie; el código se consume (BR-IAM-USER-012) |
| 8 | `POST /sign-in/two-factor` | Código erróneo o ya usado (BR-IAM-USER-010) | 400 `invalid_code`; sin cookie; el reto sigue vivo y cuenta un fallo |
| 9 | `POST /sign-in/two-factor` | Paso bloqueado (BR-IAM-USER-011), aunque el código sea correcto | 400 `two_factor_locked`; sin cookie |
| 10 | `POST /sign-in/two-factor` | Reto desconocido, caducado (> 10 min), consumido, sustituido por un login posterior, malformado o de una cuenta ya inactiva | 400 `invalid_challenge`; sin sesión |
| 11 | `POST /sign-in/two-factor` | Cuerpo con ambas pruebas, con ninguna o sin `challenge` | 400 `invalid_request`; nada se verifica ni se cuenta |
| 12 | `POST /sign-in/two-factor` | Dos envíos simultáneos del mismo código y el mismo reto | Exactamente una sesión; el otro envío da 400 |
| 13 | `POST .../enrollment` | Reto `enroll` vivo | 200 `{ otpauthUri, secret }` con `no-store`; sin cookie; no consume el reto |
| 14 | `POST .../enrollment/confirmation` | Código válido del secreto pendiente | 200 `{ recoveryCodes }` con `no-store` y cookie; una fila de sesión; 2FA activo (BR-IAM-USER-014) |
| 15 | Endpoints de enrolamiento o de código | Reto de la clase equivocada, o código erróneo en la confirmación | 400 `invalid_challenge` / `invalid_code`; sin cookie; el 2FA sigue inactivo |
| 16 | Cualquiera de los cuatro | `Origin` ausente o no permitido | 403 `access_denied` antes de mirar credencial, reto o código; el reto no se consume |
| 17 | Cualquiera de los cuatro | Más peticiones por IP que `THROTTLE_OAUTH_SIGN_IN_LIMIT` (5) en `THROTTLE_OAUTH_SIGN_IN_TTL_MS` (60000) | 429 antes del handler; el presupuesto se cuenta por endpoint |
| 18 | Cualquiera que cree la sesión | La creación de la fila falla | El error se propaga: sin sesión no hay inicio de sesión |
| 19 | — | Un access token (con o sin `act`) como prueba de sesión | Ningún endpoint lo acepta |
| 20 | — | Callers de `createSession` | Uno solo: el punto de convergencia, para todos los factores |

### Implementa

- `backend/src/@app/o-auth/flows/application/sign-in/services/o-auth-complete-sign-in.service.ts:19-24` — punto de convergencia; único llamador de producción de `createSession`.
- `backend/src/@app/o-auth/flows/application/session/o-auth-hub-session.service.ts:104-117` — `createSession`: inserta la fila con su caducidad.
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.ts:41-56` — contraseña (`:46-47`), `begin` (`:49`), rama de segundo factor sin sesión (`:50-52`) y convergencia (`:54`).
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in-two-factor.handler.ts:25-41` — exactamente una prueba (`:30`), `verify` (`:36`), error OAuth en cualquier rechazo (`:37`), convergencia solo tras aceptar (`:39`).
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-start-two-factor-enrollment.handler.ts:25-35` y `o-auth-confirm-two-factor-enrollment.handler.ts:27-43` — alta forzada.
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.ts:31-64` — `ThrottlerGuard` (`:32-33`), Origin primero (`:39`), 200 con reto sin cookie (`:52-55`), cookie y 204 (`:57-63`).
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in-two-factor.controller.ts:30-53` — Origin (`:38`), handler (`:40`), cookie y 204 (`:51-52`).
- `backend/src/@api/o-auth/flows/controllers/o-auth-start-two-factor-enrollment.controller.ts:26-43` y `o-auth-confirm-two-factor-enrollment.controller.ts:30-50` — Origin y throttling en ambos; la cookie solo en la confirmación.
- `backend/src/@app/o-auth/shared/functions/o-auth-assert-allowed-origin.function.ts:9-26` — control de `Origin` común a los cuatro controladores.
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.throttle.ts:5-10` — presupuesto compartido por los cuatro endpoints.
- `backend/src/@app/o-auth/flows/domain/errors/o-auth-second-factor-refusal.function.ts:7-18` — `invalid-code`, `locked` e `invalid-challenge` a `invalid_code`, `two_factor_locked` e `invalid_challenge` (400).
- `backend/src/@bridges/o-auth/second-factor/ports/o-auth-second-factor.port.ts:31-45` — puerto `OAUTH_SECOND_FACTOR` en el vocabulario de o-auth (HR-BRIDGES-002).
- `backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.ts:44-102` — adaptador de IAM: `begin`, `verify`, `startEnrollment`, `confirmEnrollment`.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:201-240` — la verificación del reto, el código y el bloqueo ocurre en una transacción con la fila bloqueada.
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:88-95` y `:168-170` — reto vivo: cuenta activa, no caducado, verificador coincidente; primera comprobación de las operaciones de login.
- `frontend/src/app/domains/auth/sign-in/login-form.ts:455-476` y `:482-495` — el formulario resuelve el resultado del login y envía el código (el reto vive solo en un signal).

### Tests

- `backend/src/@app/o-auth/flows/application/sign-in/services/o-auth-complete-sign-in.service.spec.ts:'OAuthCompleteSignInService (session convergence point) > creates exactly one session for the verified account id'`
- `backend/src/@app/o-auth/flows/application/sign-in/services/o-auth-complete-sign-in.service.spec.ts:'OAuthCompleteSignInService (session convergence point) > lets a session creation failure propagate: no session means no sign-in'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.spec.ts:'OAuthSignInHandler > invalid_grant > throws InvalidGrantError when the verifier returns null (unknown user, wrong password, inactive or locked account)'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.spec.ts:'OAuthSignInHandler > success > calls the convergence service once with the verified account id'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.spec.ts:'OAuthSignInHandler > success > asks the second-factor port about the VERIFIED account, after the password check'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in-two-factor.handler.spec.ts:'OAuthSignInTwoFactorHandler > accepted > verifies a TOTP code and creates the session through the convergence point exactly once'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in-two-factor.handler.spec.ts:'OAuthSignInTwoFactorHandler > accepted > verifies a recovery code the same way'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-confirm-two-factor-enrollment.handler.spec.ts:'OAuthConfirmTwoFactorEnrollmentHandler > on acceptance creates the session once and returns it with the recovery codes'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-start-two-factor-enrollment.handler.spec.ts:'OAuthStartTwoFactorEnrollmentHandler > returns the URI and the secret, and never creates a session (the challenge is not consumed)'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.spec.ts:'OAuthSignInController > a second factor is needed > answers 200 with the step and the challenge as JSON, and nothing else'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.spec.ts:'OAuthSignInController > a second factor is needed > sets NO hub_session cookie: a challenge is not a session'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in.controller.spec.ts:'OAuthSignInController > successful sign-in > answers 204 with Cache-Control: no-store and Pragma: no-cache and no body'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in-two-factor.controller.spec.ts:'OAuthSignInTwoFactorController > on acceptance signs the cookie with the session, answers 204 no-store and sends no body'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in-two-factor.controller.spec.ts:'OAuthSignInTwoFactorController > rejects a foreign Origin with 403 BEFORE the handler: the code is not checked, the challenge not consumed'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in-two-factor.controller.spec.ts:'OAuthSignInTwoFactorController > on a refusal lets the error propagate: no cookie, no status'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-sign-in-two-factor.controller.spec.ts:'OAuthSignInTwoFactorController > is throttled with the sign-in budget: ThrottlerGuard attached, limit 5 per 60 s by default'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-confirm-two-factor-enrollment.controller.spec.ts:'OAuthConfirmTwoFactorEnrollmentController > on acceptance sets the cookie and answers 200 JSON with the recovery codes, no-store'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-start-two-factor-enrollment.controller.spec.ts:'OAuthStartTwoFactorEnrollmentController > answers 200 JSON with the URI and the secret, no-store, and sets no cookie'`
- `backend/src/@app/o-auth/flows/domain/errors/oauth-flow.errors.spec.ts:'oAuthSecondFactorRefusalError > maps the port status %s to its OAuth error'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the password step > leaves a user without two-factor unchanged: 204 and the session cookie'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the password step > answers a two-factor user with 200 { step: totp, challenge } and creates no cookie and no session'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the password step > with a wrong password a two-factor user gets no challenge at all'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the code step > a valid code ends in the session cookie and a session row, and consumes the challenge'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the code step > a body with both proofs, with none, or with a malformed challenge creates nothing'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the challenge > an expired challenge is invalid_challenge even with the correct code'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the challenge > a newer sign-in replaces the previous challenge'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the challenge > an account deactivated between the two steps gets no session'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the challenge > two parallel submissions of one valid code with one challenge create exactly one session'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the Origin check on the new endpoints > refuses a foreign or missing Origin with 403 before consuming the challenge or the code'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'creates the hub session and issues no token'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'locks the account after the configured failures and answers the same body as a wrong password'`
- `frontend/src/app/domains/auth/sign-in/login-form.spec.ts:'LoginForm — second factor > shows the code step, without navigating, when the sign-in asks for a TOTP'`
- `frontend/src/app/domains/auth/sign-in/login-form.spec.ts:'LoginForm — second factor > keeps the challenge out of storage and out of the URL'`

### Reglas relacionadas

- **BR-OAUTH-HUBSESSION-008** — derogada. Conserva el punto de convergencia único, la ausencia de tokens, la respuesta no enumerante de fallos de contraseña, el `invalid_request` y el throttling; cambia que una contraseña correcta ya no siempre produce sesión: un usuario con 2FA recibe antes un reto.
- **BR-OAUTH-HUBSESSION-007** — extendida: el mismo control de `Origin` guarda los tres endpoints nuevos y se evalúa primero.
- **BR-OAUTH-HUBSESSION-003** — la sesión creada por cualquier factor sigue siendo una fila revocable; `/authorize` exige fila viva.
- **BR-IAM-USER-003** y **BR-IAM-USER-004** — el verificador de contraseña reutilizado; los fallos del segundo factor no tocan su contador.
- **BR-IAM-USER-009**, **BR-IAM-USER-010**, **BR-IAM-USER-011**, **BR-IAM-USER-012** — qué se guarda del reto, un solo uso del código, bloqueo y códigos de recuperación (los invariantes de IAM detrás de `verify`).
- **BR-IAM-USER-014** — el alta forzada dentro del login.
- **BR-IAM-USER-015** — con la capacidad apagada el sign-in se comporta como en la regla derogada.

---

## Cascadas que dispara este agregado

- **`POST /o-auth/sign-in/two-factor` (código o código de recuperación)** → ver **BR-IAM-USER-010**, **BR-IAM-USER-011** y **BR-IAM-USER-012** (un solo uso del código, bloqueo y códigos de recuperación; viven en
  [`user.md`](../../iam/business-rules/user.md)).
- **`POST /o-auth/sign-in/two-factor/enrollment*` (alta forzada)** → ver **BR-IAM-USER-014** (vive en [`user.md`](../../iam/business-rules/user.md)).
