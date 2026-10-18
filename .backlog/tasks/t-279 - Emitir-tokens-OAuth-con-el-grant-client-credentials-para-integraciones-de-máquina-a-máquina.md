---
id: T-279
title: >-
  Emitir tokens OAuth con el grant client credentials para integraciones de
  máquina a máquina
status: Done
assignee: []
created_date: '2026-10-15 18:47'
updated_date: '2026-10-17 22:22'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:o-auth'
milestone: m-19
dependencies: []
references:
  - >-
    .backlog/tasks/t-158 -
    Descubrir-la-API-de-SAP-BTP-para-el-envío-de-facturas.md
priority: high
type: feature
ordinal: 148001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la app de BTP de ACME tiene que descargar el PDF de cada factura enviada desde un endpoint del portal, y su desarrollador pide autenticarse con OAuth2 client credentials. El backend no emite ese tipo de token.
Evidencia: CLIENT_CREDENTIALS está en el enum de o-auth (o-auth-client.field-schema.ts:24), pero o-auth-create-token.handler.ts:45-80 solo despacha REFRESH_TOKEN y AUTHORIZATION_CODE y responde unsupported_grant_type a cualquier otro. La aplicación OAuth ya tiene secret (o-auth-drizzle-application.schema.ts:25) e IamAccount ya tiene el tipo SERVICE. Respuestas del desarrollador de BTP en T-158 (2026-10-15).
Hecho cuando: un sistema externo pide un token con client_id y secret, y con él llama a un endpoint protegido con @Auth según los permisos de una cuenta de servicio.

Test command: pnpm --filter aurora-back test src/@app/o-auth/

Files to touch:
- backend/src/@app/o-auth/
- backend/src/@api/o-auth/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El endpoint de token acepta grant_type=client_credentials con las credenciales del cliente en la cabecera Basic y devuelve un access token, con tests
- [x] #2 El token identifica una cuenta de tipo SERVICE ligada al cliente, y el guard JWT y @Auth la autorizan por sus permisos como a cualquier otra cuenta, con tests
- [x] #3 Con este grant no se emite refresh token
- [x] #4 Unas credenciales inválidas responden invalid_client con 401, sin distinguir un cliente inexistente de un secreto erróneo, con tests
- [x] #5 Un cliente que no tiene el grant CLIENT_CREDENTIALS recibe unauthorized_client, con tests
- [x] #6 /security-review pasa sobre el diff y sus hallazgos confirmados están corregidos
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
## Evidencia de los criterios de aceptación

- **#1** `grant_type=client_credentials` con Basic devuelve el access token con HTTP 200: `o-auth-create-token-client-credentials.service.ts`, `o-auth-create-token.controller.ts` (`@HttpCode(200)`, RFC 6749 §5.1). e2e `client-credentials.e2e-spec.ts` › 'issues an access token with no refresh token and writes the audit rows' (11/11).
- **#2** El `sub` del JWT y la fila del access token llevan la única cuenta SERVICE activa del cliente (`loadServiceAccountByClientId` en `ACCOUNT_LOADER`, BR-OAUTH-ACCESSTOKEN-007). e2e: `POST /iam/tags/get` con `@Auth('iam.tag.get')` responde 200 y un endpoint sin el permiso queda rechazado por el guard (HTTP 401 con cuerpo 403, comportamiento previo; T-285 lo pasa a 403).
- **#3** Sin refresh token: la respuesta no tiene la clave `refresh_token` y no se crea fila de refresh (e2e y spec del servicio).
- **#4** Secret erróneo y cliente desconocido devuelven el mismo 401 `invalid_client`, con `WWW-Authenticate: Basic` (RFC 6749 §5.2). e2e › cuerpos idénticos; spec del controlador.
- **#5** Una aplicación sin cliente `CLIENT_CREDENTIALS` recibe `unauthorized_client` (e2e + spec del servicio + spec del selector). Un cliente inactivo cuenta como inexistente (BR-OAUTH-CLIENT-001).
- **#6** `/security-review` (2026-10-17): 1 hallazgo confirmado (el `isActive` del cliente no se leía en ningún grant), corregido en 6c724e6e5 con tests unitarios y e2e. `judgment-day` con dos jueces: APROBADO tras una ronda de arreglo (9f4c2faa2, 0bc02d731).

Tests: unitarios o-auth/authentication/@bridges/iam en verde (777 + logout 27); e2e o-auth, authentication e iam en verde salvo la interferencia conocida entre `two-factor-sign-in` y `password-reset` en paralelo (las dos pasan por separado). `test:packager` 330/330, `cli:test` 3662 en verde.

Adyacentes aprobados en sesión: `/token` responde 200 en los tres grants; cliente inactivo = inexistente en todos los grants y en `/logout`. Tareas derivadas: T-284 (retirar la API GraphQL de credential) y T-285 (guard de permisos a 403).

## Registro de ejecución

- **Modo:** supervisada — tier:complex por SDD que toca la autenticación del endpoint de token y pidió decisiones del propietario en cada fase
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day (1) y security-review (1)
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 21 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #463
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-17 22:22
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
