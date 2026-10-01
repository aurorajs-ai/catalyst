---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/hub-session
last_updated: 2026-10-01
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
paths:
  - backend/src/@app/o-auth/flows/application/session/**
  - backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.ts
  - backend/src/@api/authorization-code/controllers/**
  - frontend/src/app/domains/auth/sign-out/**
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
| Estado    | `active`                                                                      |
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
| Estado    | `active`                                                               |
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

- `backend/src/@api/o-auth/flows/controllers/o-auth-session.controller.ts`:55-69 — comprobación y 403.
- `backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.ts` — función pura de decisión.

### Tests

- `backend/src/@app/o-auth/shared/functions/o-auth-is-allowed-origin.function.spec.ts`
- `backend/src/@api/o-auth/flows/controllers/o-auth-session.controller.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'refuses a foreign Origin and a missing Origin with 403 and sets no cookie'

### Reglas relacionadas

- **BR-OAUTH-HUBSESSION-005** — segunda condición para crear la sesión.

---

## BR-OAUTH-HUBSESSION-005 — Un token con `act` no puede crear una hub_session

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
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

- `backend/src/@api/o-auth/flows/controllers/o-auth-session.controller.ts`:80-97 — `actorId !== null` o token no vivo lanzan 401.
- `backend/src/@app/o-auth/flows/application/session/o-auth-hub-session.service.ts`:103-132 — `verifyAccessToken`, `isAccessTokenLive` y `createSession`.

### Tests

- `backend/src/@api/o-auth/flows/controllers/o-auth-session.controller.spec.ts`
- `backend/src/@app/o-auth/flows/application/session/o-auth-hub-session.service.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'refuses an impersonation token (it carries act) even from an allowed Origin'

### Reglas relacionadas

- **BR-OAUTH-CREDENTIAL-004** — el token de impersonación es solo access token y de TTL corto.
- **BR-OAUTH-HUBSESSION-004** — comprobación de `Origin` previa.
