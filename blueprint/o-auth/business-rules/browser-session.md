---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/browser-session
last_updated: 2026-12-23
keywords:
  - sesión de navegador
  - browser session
  - backend for frontend
  - BFF
  - cookie de sesión
  - session cookie
  - HttpOnly
  - cifrado de tokens
  - encrypted tokens
  - clave de identidad
  - identity key
  - X-Aurora-Session
  - session_identity_changed
  - session_unavailable
  - renovación de tokens
  - token renewal
  - caducidad de la sesión
  - session lifetime
  - CSRF
paths:
  - blueprint/o-auth/browser-session.module.yaml
  - backend/src/@app/o-auth/browser-session/**
  - backend/src/@app/o-auth/flows/application/browser-session/**
  - backend/src/@api/o-auth/flows/controllers/o-auth-browser-*.ts
  - backend/src/@bridges/o-auth/browser-session/**
  - backend/src/@aurora/modules/authentication/infrastructure/guards/**
  - frontend/src/@aurora/modules/authentication/**
---

# Reglas de Sesión de navegador

> **Glosario**:
>
> - **sesión de navegador**: sesión que un navegador mantiene con el backend de su propia aplicación; el backend guarda los tokens y el navegador solo una cookie.
> - **clave de identidad**: valor aleatorio que identifica bajo qué cuenta actúa la sesión; cambia con cada impersonación.
> - **emisor**: el servidor que firma los tokens; el propio backend en `local-provider`, el hub en `aurora-hub`.

---

## BR-OAUTH-BROWSERSESSION-001 — Ningún token llega al navegador: la cookie lleva un identificador opaco, el servidor guarda solo su hash y cifra los tokens

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | `openspec/changes/archive/2026-12-23-adopt-full-bff-browser-session/proposal.md` |

### Enunciado

El backend custodia el access token y el refresh token de la sesión de un navegador y no los envía nunca en un cuerpo, una cabecera, una cookie, una URL ni un mensaje de socket. Vale para `local-provider` y para `aurora-hub`. El navegador recibe solo la cookie de sesión y el estado de la sesión. La cookie lleva un identificador aleatorio de 256 bits: la tabla guarda su SHA-256 y los tokens cifrados con el par de claves de la aplicación.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | El usuario completa el inicio de sesión | Respuesta con el estado de la sesión y `Set-Cookie`, sin tokens |
| 2 | Cookie con la configuración por defecto | `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, sin `Domain`; nombre `__Host-Http-aurora-session-<código>` |
| 3 | `OAUTH_BROWSER_SESSION_COOKIE_SECURE=false` (HTTP local) | Cookie sin `Secure` y sin prefijo; lo demás no cambia |
| 4 | Se lee la tabla `o_auth_browser_session` | Ninguna columna contiene la cookie, un JWT ni un refresh token en claro |
| 5 | Los tokens no se pueden descifrar con las claves actuales | La sesión se da por terminada: HTTP 401 |
| 6 | Inicio de sesión con una cookie de sesión anterior | Se crea una sesión con otro identificador y la anterior termina |
| 7 | Inicio o fin de una impersonación por `/auth/impersonation` | Respuesta con el estado de la sesión, sin tokens |
| 8 | `GET /auth/session` con sesión viva | Cuenta, actor, clave de identidad y caducidad; ningún token |
| 9 | Petición con cabecera `Authorization`, válida o no | Esa cabecera es la única credencial; la cookie se ignora |
| 10 | `OAUTH_STRATEGY=none` | La cookie no tiene efecto y no se abren sesiones |

### Implementa

- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.ts:103-124` — identificador aleatorio, digest y alta de la sesión.
- `backend/src/@app/o-auth/browser-session/domain/o-auth-browser-session.field-schema.ts:33-56` — tokens de tipo `encrypted`.
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.ts:340-351` — sesión que no se puede descifrar.
- `backend/src/@app/o-auth/shared/functions/o-auth-serialize-browser-session-cookie.function.ts:25-41` — atributos de la cookie.
- `backend/src/@app/o-auth/shared/functions/o-auth-browser-session-cookie-name.function.ts:15-22` — nombre de la cookie.
- `backend/src/@api/o-auth/flows/controllers/o-auth-browser-session.controller.ts:92-128` — inicio de sesión y estado.
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.ts:130-137` — precedencia de `Authorization`.

### Tests

- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'returns a random identifier of 256 bits and stores only its SHA-256'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'lets no clear token reach the persistence layer'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'treats a row that cannot be decrypted as an ended session'`
- `backend/src/@app/o-auth/shared/functions/o-auth-serialize-browser-session-cookie.function.spec.ts:'writes a host cookie that scripts and other sites cannot use'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-browser-session.endpoints.spec.ts:'ends the session that the browser held before'`
- `backend/test/acceptance/o-auth/browser-session-sign-in.e2e-spec.ts:'signs in, serves a request with the cookie and signs out, with no token in any answer'`
- `backend/test/acceptance/o-auth/browser-session-hub.e2e-spec.ts:'signs in with HTTP Basic, serves and renews requests, and signs out, with no token in any answer'`
- `backend/test/acceptance/o-auth/browser-session-impersonation.e2e-spec.ts:'acts as the target until the operator ends it, with no token in any answer'`

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-004** — el emisor no guarda tokens; esta sesión es la excepción y los guarda cifrados.
- **BR-OAUTH-CREDENTIAL-005** — la mutación de impersonación devuelve un token y rechaza la cookie.
- **BR-OAUTH-APPLICATION-004** — el backend se identifica con el secret de la aplicación.

---

## BR-OAUTH-BROWSERSESSION-002 — La sesión del navegador dura como máximo 12 horas desde el inicio de sesión (configurable) y ninguna renovación la alarga

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | `openspec/changes/archive/2026-12-23-adopt-full-bff-browser-session/proposal.md` |

### Enunciado

La caducidad se fija al iniciar sesión: `OAUTH_BROWSER_SESSION_TTL_SECONDS` segundos, 43200 por defecto. La actividad, la renovación de los tokens y una impersonación no la mueven. La cookie caduca a la vez. Al caducar, la sesión termina y sus tokens se revocan en su emisor, sin que un fallo de esa revocación la mantenga viva.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | Inicio de sesión con la configuración por defecto | Caduca a las 12 horas |
| 2 | `OAUTH_BROWSER_SESSION_TTL_SECONDS=3600` | Las sesiones nuevas caducan a la hora |
| 3 | Se renuevan los tokens | La caducidad no cambia |
| 4 | Empieza o termina una impersonación | La caducidad no cambia |
| 5 | Llega una petición con la sesión caducada | HTTP 401, cookie borrada y refresh token revocado, aunque a este le queden días |
| 6 | Nadie vuelve a usar una sesión caducada | La purga diaria revoca sus tokens y borra la fila |
| 7 | El usuario cierra la sesión antes | La sesión termina, la cookie se borra y los tokens se revocan |

### Implementa

- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.ts:106-109` — cálculo de la caducidad.
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.ts:135-138` — fin de la sesión caducada.
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.ts:353-372` — revocación en el emisor.
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session-purge.service.ts:33` — purga diaria.

### Tests

- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'fixes the expiry at 12 hours by default'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'takes the maximum from OAUTH_BROWSER_SESSION_TTL_SECONDS'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'ends an expired session and revokes its refresh token at the issuer'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'keeps the expiry and the identity key through a renewal'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session-purge.service.spec.ts:'deletes the ended sessions, and revokes each expired one before it deletes it'`
- `backend/test/acceptance/o-auth/browser-session-impersonation.e2e-spec.ts:'purges ended and expired sessions, and revokes the tokens of the expired ones first'`

### Reglas relacionadas

- **BR-OAUTH-BROWSERSESSION-005** — la renovación de los tokens dentro de este plazo.
- **BR-OAUTH-HUBSESSION-003** — la sesión del hub es otra sesión; esta regla no cambia su duración.

---

## BR-OAUTH-BROWSERSESSION-003 — Una petición autenticada con la cookie exige la cabecera propia y un `Origin` permitido

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | `openspec/changes/archive/2026-12-23-adopt-full-bff-browser-session/proposal.md` |

### Enunciado

El navegador adjunta la cookie por su cuenta, así que la cookie sola no prueba quién escribió la petición. Toda petición que se autentica con ella lleva la cabecera `X-Aurora-Session`; si además trae `Origin`, su valor está en `APP_CORS_ORIGIN`. Si falla una de las dos comprobaciones, la respuesta es HTTP 403 antes de leer la sesión y sin ejecutar ningún handler.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | Cookie sin `X-Aurora-Session` | HTTP 403 |
| 2 | Cookie, cabecera y un `Origin` que no está en `APP_CORS_ORIGIN` | HTTP 403 |
| 3 | `APP_CORS_ORIGIN` sin valor y petición con `Origin` | HTTP 403 |
| 4 | Cookie y cabecera, sin `Origin` (lectura del mismo origen) | Esta comprobación no la rechaza |
| 5 | `GET /auth/session` y `POST /auth/logout` | Exigen las dos comprobaciones, pero ignoran el valor de la cabecera |
| 6 | Navegaciones `GET /auth/login` y `GET /auth/logout` | Exentas |
| 7 | Petición con `Authorization` | No se aplica: la cookie no es su credencial |
| 8 | Punto de acceso MCP | Solo admite Bearer; la cookie no es una credencial |

### Implementa

- `backend/src/@aurora/modules/authentication/infrastructure/guards/assert-browser-session-request-not-forged.ts:13-34` — las dos comprobaciones.
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.ts:148-152` — las ejecuta antes de resolver la sesión.
- `backend/src/@api/o-auth/flows/controllers/o-auth-browser-session.controller.ts:120` — estado de la sesión.
- `backend/src/@api/o-auth/flows/controllers/o-auth-browser-session.controller.ts:227` — cierre de sesión.
- `backend/src/@api/mcp/controllers/mcp.controller.ts:33` — `@BearerOnly()`.

### Tests

- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.browser-session.spec.ts:'answers 403 without the custom header'`
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.browser-session.spec.ts:'answers 403 for an origin that APP_CORS_ORIGIN does not list'`
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.browser-session.spec.ts:'answers 403 for any origin when APP_CORS_ORIGIN is not set'`
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.browser-session.spec.ts:'does not refuse a read without an Origin header'`
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.browser-session.spec.ts:'wins over the cookie, with no custom header and no origin check'`
- `backend/test/acceptance/o-auth/browser-session-requests.e2e-spec.ts:'refuses a request that does not prove its origin, before the session is read'`
- `backend/test/acceptance/o-auth/browser-session-requests.e2e-spec.ts:'gives the MCP endpoint no credential in the cookie'`
- `backend/test/acceptance/o-auth/browser-session-requests.e2e-spec.ts:'accepts a CORS preflight for X-Aurora-Session from APP_CORS_ORIGIN only'`

### Reglas relacionadas

- **BR-OAUTH-BROWSERSESSION-004** — el valor de la misma cabecera es la clave de identidad.

---

## BR-OAUTH-BROWSERSESSION-004 — Una petición escrita bajo una identidad nunca se ejecuta bajo otra: la clave de identidad debe coincidir

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | `openspec/changes/archive/2026-12-23-adopt-full-bff-browser-session/proposal.md` |

### Enunciado

Cada sesión tiene una clave de identidad aleatoria, que cambia al empezar y al terminar una impersonación. El navegador la envía en `X-Aurora-Session`. Si no coincide con la de la sesión, la respuesta es HTTP 409 `session_identity_changed` y la petición no se ejecuta. Una impersonación caducada o rechazada devuelve la sesión al operador con otra clave, así que la petición que la descubre tampoco se ejecuta como el operador.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | La clave enviada es la de la sesión | La petición se ejecuta |
| 2 | Otra pestaña empezó o terminó una impersonación | HTTP 409; la petición no se ejecuta |
| 3 | Otro usuario inició sesión en otra pestaña | HTTP 409; la petición no se ejecuta como ese usuario |
| 4 | Se renuevan los tokens | La clave no cambia |
| 5 | La impersonación caduca, o su token se revoca antes | La sesión vuelve al operador una sola vez; todas las peticiones simultáneas reciben HTTP 409 |
| 6 | Una impersonación se emite, pero la sesión ya cambió de identidad | No se guarda, su token se revoca y la respuesta es HTTP 409 |
| 7 | Sesión que ya impersona e intenta otra impersonación | La rechaza el flujo de impersonación (BR-OAUTH-CREDENTIAL-001) |
| 8 | Handshake del socket de voz con otra clave | Se rechaza como credencial no válida |
| 9 | `GET /auth/session` y `POST /auth/logout` | El valor de la clave se ignora |

### Implementa

- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.ts:227-234` — comparación y HTTP 409.
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/is-same-identity-key.ts` — comparación en tiempo constante.
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/browser-session-credential.service.ts:80-82` — comparación en los sockets.
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.ts:157-192` — inicio y fin de la impersonación bajo una clave nueva.
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.ts:335-338` — vuelta al operador con un único `UPDATE` condicional.
- `frontend/src/@aurora/modules/graphql/apollo.factory.ts:69-73` — el frontend envía la clave que tenía al escribir la petición.

### Tests

- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.browser-session.spec.ts:'answers 409 when the client holds the key %j'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'acts as the target under a new identity key and keeps the operator tokens'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'restores once for five concurrent requests after the expiry'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'starts nothing for a session that is no longer under the identity of the request'`
- `backend/src/@api/o-auth/flows/controllers/o-auth-browser-session.endpoints.spec.ts:'revokes the token it cannot store and answers 409'`
- `backend/test/acceptance/o-auth/browser-session-requests.e2e-spec.ts:'answers 409 for the key of another identity and runs nothing'`
- `backend/test/acceptance/o-auth/browser-session-impersonation.e2e-spec.ts:'runs none of the requests that find the impersonation expired, and returns to the operator'`
- `backend/test/acceptance/o-auth/browser-session-renewal.e2e-spec.ts:'restores the operator once for five concurrent requests of two instances'`

### Reglas relacionadas

- **BR-OAUTH-BROWSERSESSION-003** — la presencia de la cabecera prueba el origen; su valor, la identidad.
- **BR-OAUTH-CREDENTIAL-001** — vetos de la impersonación, sin cambios.
- **BR-OAUTH-CREDENTIAL-006** — auditoría de la impersonación, sin cambios.

---

## BR-OAUTH-BROWSERSESSION-005 — Una sesión se renueva una sola vez a la vez, y un `invalid_grant` la termina

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | `openspec/changes/archive/2026-12-23-adopt-full-bff-browser-session/proposal.md` |

### Enunciado

El backend renueva el access token cuando le quedan 30 segundos o menos. El refresh token es de un solo uso, así que una única petición lo presenta y las demás esperan su resultado, también entre instancias. No hay ninguna transacción abierta durante la renovación. Solo un `invalid_grant` del emisor termina la sesión; si el emisor no responde o falla, la sesión se conserva.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | Al access token le quedan más de 30 segundos | No se renueva |
| 2 | Diez peticiones simultáneas con el token caducado, en dos instancias | El emisor recibe una renovación y las diez se sirven |
| 3 | El emisor responde `invalid_grant` | La sesión termina: HTTP 401 `invalid_token` y cookie borrada |
| 4 | El emisor no responde o falla | HTTP 503 `session_unavailable`; la sesión sigue y se renueva después |
| 5 | La instancia que renueva se detiene | Otra petición puede renovar a los 10 segundos |
| 6 | El usuario cierra la sesión durante la renovación | No se guarda el par nuevo y se revoca |
| 7 | Una petición leyó el token anterior y otra lo renovó | La sesión se lee una vez más y la petición se sirve con el token nuevo |
| 8 | Hay una impersonación viva | No se renueva el token del operador; el de impersonación no se renueva nunca |

### Implementa

- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.ts:24-28` — margen de 30 segundos y límite de 10 segundos.
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.ts:208-226` — reserva de la renovación y espera.
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.ts:233-277` — renovación y sus resultados.
- `backend/src/@app/o-auth/browser-session/infrastructure/drizzle/o-auth-drizzle-browser-session.repository.ts:48` — reserva atómica.
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session-issuer.service.ts:125-149` — petición al emisor y lectura de `invalid_grant`.
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.ts:144-172` — segundo intento tras una rotación paralela.

### Tests

- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'uses an access token that is valid for more than 30 seconds'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'renews an access token that expires within 30 seconds'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'ends the session when the issuer refuses the refresh token'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'keeps the session when the issuer is not available, and renews later'`
- `backend/src/@app/o-auth/flows/application/browser-session/o-auth-browser-session.service.spec.ts:'stores nothing and revokes the new pair when the session ends during the grant'`
- `backend/test/acceptance/o-auth/browser-session-renewal.e2e-spec.ts:'gives one grant for ten concurrent requests of two instances'`
- `backend/test/acceptance/o-auth/browser-session-renewal.e2e-spec.ts:'holds no transaction open during the grant'`
- `backend/test/acceptance/o-auth/browser-session-renewal.e2e-spec.ts:'takes a lost lease after it expires, and not before'`
- `backend/test/acceptance/o-auth/browser-session-hub.e2e-spec.ts:'ends the session when the hub refuses the refresh token'`
- `backend/test/acceptance/o-auth/browser-session-hub.e2e-spec.ts:'answers 503 and keeps the session while the hub is down'`
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.browser-session.spec.ts:'resolves once more, for all the fields, after a parallel rotation'`

### Reglas relacionadas

- **BR-OAUTH-REFRESHTOKEN-002** — reutilizar un refresh token revoca toda su familia; por eso solo lo presenta una petición.
- **BR-OAUTH-BROWSERSESSION-002** — la renovación no alarga la sesión.
