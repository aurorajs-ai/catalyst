---
id: T-285
title: >-
  Responder 403 cuando a una cuenta autenticada le falta el permiso de un
  endpoint @Auth
status: Done
assignee: []
created_date: '2026-10-17 20:55'
updated_date: '2026-10-17 23:02'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:authentication'
milestone: m-25
dependencies:
  - T-279
references:
  - T-279
priority: medium
type: bug
ordinal: 157001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `AuthorizationPermissionsGuard` rechaza una cuenta autenticada sin el permiso con `UnauthorizedException` (HTTP 401) y cuerpo `{ statusCode: 403, error: 'Forbidden' }`. Un cliente externo, como la app de BTP de T-279, lee ese 401 como un token inválido. El estándar (RFC 9110 §15.5.4) pide 403. El visor de informes del frontend ya espera un 403 que no le llega.
Evidencia: `backend/src/@aurora/modules/authentication/infrastructure/guards/authorization-permissions.guard.ts` lanza `UnauthorizedException`. La conformidad con el spec de T-279 (2026-10-17) lo midió en `client-credentials.e2e-spec.ts`, y otras suites fijan el 401 (`storage-account-file-manager-rest.e2e-spec.ts:314`). El frontend solo renueva la sesión ante un 401 con `invalid_token` (`apollo.factory.ts:122`), así que el cambio no afecta a la renovación.
Hecho cuando: un permiso ausente responde HTTP 403 en REST y GraphQL, y un token ausente o inválido sigue respondiendo 401.

Test command: pnpm --filter aurora-back test src/@aurora/modules/authentication/

Files to touch:
- backend/src/@aurora/modules/authentication/infrastructure/guards/authorization-permissions.guard.ts
- backend/test/acceptance/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una cuenta autenticada sin el permiso recibe HTTP 403 con el cuerpo actual (statusCode 403, error Forbidden), en REST y en GraphQL, con tests
- [x] #2 Un token ausente o inválido sigue recibiendo 401 invalid_token
- [x] #3 Las suites e2e que fijaban el 401 de permiso pasan a esperar 403, y la e2e completa pasa con --maxWorkers=4
- [x] #4 /security-review pasa sobre el diff y sus hallazgos confirmados están corregidos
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
Evidencia de los criterios (rama task/T-285, commits e468dde36 y 42f7dea9d):

- AC #1: `authorization-permissions.guard.ts` lanza `ForbiddenException` con el mismo cuerpo. El test unitario nuevo `authorization-permissions.guard.spec.ts` cubre REST y GraphQL (clase, `getStatus()` 403, cuerpo exacto y clave `'permissions'` sobre `getClass()`); falla en rojo con el guard antiguo. En e2e, REST 403 en `client-credentials`, `storage-account-file-manager-rest`, `impersonate-token-guarded-transports`, `custom-field-permissions` y otras; GraphQL (HTTP 200, `extensions.code` FORBIDDEN, `originalError.statusCode` 403) en `impersonate-token-guarded-transports:284` y `storage-account-file-manager-graphql:366`. `rules-engine-capability` demuestra que rechaza el guard y no el manejador mediante el mensaje exacto y operaciones sin comprobación propia.
- AC #2: `AuthenticationJwtGuard` no cambia; siguen en 401 `invalid_token` `revocation-and-sessions`, `password-reset`, `iam-account-self-service` y los casos anónimos de `impersonate`, `rules-engine-capability` y `custom-field-permissions`. Dos jueces ciegos confirmaron que ningún 401 de token pasó a 403.
- AC #3: ningún 401 de permiso queda en `backend/test/acceptance/` (verificado por los dos jueces). E2E completa con --maxWorkers=4: 42 ficheros y 657 tests en verde en la primera ejecución. Tras las correcciones de la revisión, las ejecuciones completas fallan solo en dos tests de `iam/password-reset` (sign-in responde 200 `second-factor` en vez de 204), que pasan aislados (12/12) y fallan IGUAL en la e2e completa de `origin/main` (e3c94f7e6) sin este cambio: fallo previo e intermitente por estado compartido, ajeno a T-285.
- AC #4: revisión de seguridad en contexto nuevo (equivalente a /security-review; el comando integrado no es invocable desde el orquestador) sin hallazgos: lógica de permitir/denegar y orden de guards sin cambios, sin fuga nueva, renovación de sesión del frontend intacta.
- DoD #1: `pnpm --filter aurora-back test src/@aurora/modules/authentication/` → 15 ficheros, 139 tests en verde.
- DoD #2: Prettier limpio en los .ts del diff (las tres SKILL.md ya daban aviso en main y el script `format` solo cubre .ts); `hr:lint-barrels` sin avisos en ficheros del diff (pre-commit: sin violaciones).
- Revisión: judgment-day con dos jueces + revisión de calidad; 5 hallazgos verificados corregidos (test guard-vs-manejador, tres specs vivas, BR-AUTOMATION-RULES-ENGINE-016, assert del Reflector, comentarios); re-juicio con 2 defectos menores corregidos. JUDGMENT: APPROVED.
- Espejo regenerado con `publish.mjs`; `test:packager` 334/334 y `cli:test` 3689 en verde.

PR abierta: https://github.com/avvale/aurora-catalyst/pull/464

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #464
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-17 23:02
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
