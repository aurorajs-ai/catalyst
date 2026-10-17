---
id: T-285
title: >-
  Responder 403 cuando a una cuenta autenticada le falta el permiso de un
  endpoint @Auth
status: In Progress
assignee: []
created_date: '2026-10-17 20:55'
updated_date: '2026-10-17 22:24'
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
- [ ] #1 Una cuenta autenticada sin el permiso recibe HTTP 403 con el cuerpo actual (statusCode 403, error Forbidden), en REST y en GraphQL, con tests
- [ ] #2 Un token ausente o inválido sigue recibiendo 401 invalid_token
- [ ] #3 Las suites e2e que fijaban el 401 de permiso pasan a esperar 403, y la e2e completa pasa con --maxWorkers=4
- [ ] #4 /security-review pasa sobre el diff y sus hallazgos confirmados están corregidos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
