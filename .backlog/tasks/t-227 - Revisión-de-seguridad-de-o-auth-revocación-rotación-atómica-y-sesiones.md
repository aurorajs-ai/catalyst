---
id: T-227
title: 'Revisión de seguridad de o-auth: revocación, rotación atómica y sesiones'
status: Done
assignee: []
created_date: '2026-10-01 09:46'
updated_date: '2026-10-01 20:46'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:o-auth'
milestone: m-25
dependencies: []
priority: high
type: bug
ordinal: 99001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: o-auth tiene defectos de seguridad medidos en código que permiten seguir dentro del sistema sin derecho a hacerlo. Hay que corregirlos antes de construir el perfil, el reset de contraseña, el magic link y el 2FA.

Evidencia: medido 2026-10-01.
- D1: una cuenta inactiva sigue refrescando tokens; solo el grant PASSWORD comprueba isActive (@bridges/iam/account/adapters/iam-account-loader.adapter.ts:51-56).
- D2: la rotación del refresh token no es atómica (create-token/services/o-auth-create-token-refresh.service.ts:61 y :98).
- D3: el logout no invalida el access JWT hasta 1 h (revoke-token/services/o-auth-revoke-token.service.ts:60-61).
- D4: cambiar la contraseña no revoca tokens (0 coincidencias de revoke en @app/iam y @api/iam).
- D5: enumeración de usuarios por tiempo y bcrypt.compareSync bloqueante (@app/iam/user/application/find/iam-find-user-by-username-password.service.ts:31-33).
- D6: access y refresh tokens guardados en claro (o-auth-refresh-token.field-schema.ts:32-33).
- D7: un token de impersonación crea una hub_session normal (jwt-signer.adapter.ts:181-189 ignora act).
- Sin bloqueo por cuenta tras fallos (solo throttle por IP).
- Login CSRF: POST /o-auth/session acepta access_token urlencoded sin comprobar Origin (o-auth-session.controller.ts:42, main.ts:43).
- hub_session es un JWT sin estado de 8 h: no se puede revocar en servidor.

Hecho cuando: los defectos anteriores están corregidos con test que falla sin el arreglo. Se permiten cambios de esquema (no hay nada en producción).

Fuera de alcance (decidido 2026-10-01): aplicar scopes al token; no hay aplicaciones externas previstas.

Test command: pnpm --filter aurora-back test src/@app/o-auth/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una cuenta inactiva no obtiene tokens por refresh ni por authorization code, y el guard rechaza su access token
- [x] #2 Dos peticiones concurrentes con el mismo refresh token producen como máximo un par válido; la reutilización revoca la familia
- [x] #3 El logout invalida el access token antes de su caducidad
- [x] #4 Cambiar la contraseña revoca los tokens y las sesiones de la cuenta
- [x] #5 El login tarda lo mismo con un usuario inexistente y usa bcrypt asíncrono
- [x] #6 Los access y refresh tokens se guardan como hash, no en claro
- [x] #7 Un token con act no puede crear una hub_session
- [x] #8 Una cuenta se bloquea temporalmente tras N intentos fallidos de login
- [x] #9 Los endpoints que fijan cookie de sesión rechazan peticiones de otro origen
- [x] #10 La hub_session se puede revocar en servidor
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Change OpenSpec harden-o-auth-revocation-and-sessions, rama task/T-227. Evidencia por criterio (código + test que falla sin el arreglo):
#1 Cuenta inactiva: grants refresh (o-auth-create-token-refresh.service.ts, account.isActive) y authorization_code (o-auth-create-token-authorization-code.service.ts:114); guard AccessTokenLivenessService.assertLive comprueba cuenta activa. Tests: refresh/auth-code service specs; local-provider.adapter.spec; e2e revocation-and-sessions (desactivación por SQL).
#2 Rotación atómica: OAuthDrizzleRefreshTokenRepository.revokeIfActive (UPDATE condicional) + revokeFamily; el perdedor de la carrera recibe invalid_grant sin revocar la familia. Tests: refresh service spec; e2e con Promise.all que comprueba que el par ganador sigue vivo y que la reutilización mata la familia.
#3 Logout: el guard lee la fila por jti en cada petición; /o-auth/revoke revoca refresh y access (RFC 7009, ligado al cliente emisor); el frontend revoca el token de impersonación. Tests: local-provider spec, revoke service spec, e2e (401 invalid_token tras revocar).
#4 Cambio de contraseña: IAM revoca de forma síncrona tokens y sesiones por el puerto IAM_ACCOUNT_SESSION_REVOKER (@bridges). Tests: specs de los handlers de IAM; e2e.
#5 Login: un único bcrypt.compare asíncrono con DUMMY_HASH en usuario inexistente/inactivo/bloqueado. Test: iam-find-user-by-username-password.service.spec.
#6 Sin tokens en claro: columna access_token.token eliminada; refresh guardado como SHA-256 (token_hash). Tests: e2e token-masking y revocation-and-sessions (la BD solo tiene el digest).
#7 Token con act no crea hub_session: o-auth-session.controller.ts. Tests: controller spec; e2e (401).
#8 Bloqueo: reserva atómica reserveLoginAttempt en iam_user (failed_login_attempts, locked_until; OAUTH_LOGIN_MAX_ATTEMPTS, OAUTH_LOGIN_LOCK_SECONDS). Tests: service y repository specs; e2e.
#9 Origin: POST /o-auth/session comprueba Origin contra APP_CORS_ORIGIN (403 access_denied). Tests: o-auth-is-allowed-origin spec, controller spec, e2e.
#10 hub_session revocable: módulo o-auth/session (tabla o_auth_session), cookie con jti = fila; el logout revoca la fila. Tests: hub-session service spec; e2e (cookie copiada muerta tras logout).
Puertas: conformidad de spec, /security-review, judgment-day (5 rondas, APPROVED), /code-review high; e2e completa 30/30 (los fallos intermitentes vistos fueron Postgres 53300 too many clients en la BD compartida).

## Registro de ejecución

- **Modo:** supervisada — tarea Complex con mode:supervised y path:sdd (o-auth, frontera de autenticación)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 5 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra (ejecución de la e2e contra la BD compartida y marcado de la DoD en el tablero)
- **Fallos de entorno:** otro — Postgres 53300 too many clients en la e2e con paralelismo total
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #384
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-01 20:46
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
