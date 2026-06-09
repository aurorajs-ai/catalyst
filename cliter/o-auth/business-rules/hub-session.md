---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/hub-session
last_updated: 2026-06-09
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
| Estado    | `active`                                                                      |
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
