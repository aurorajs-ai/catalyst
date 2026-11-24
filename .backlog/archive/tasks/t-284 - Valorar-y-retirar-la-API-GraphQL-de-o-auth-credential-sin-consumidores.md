---
id: T-284
title: 'Valorar y retirar la API GraphQL de o-auth/credential, sin consumidores'
status: To Do
assignee: []
created_date: '2026-10-17 20:37'
updated_date: '2026-10-17 23:57'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:o-auth'
milestone: m-25
dependencies:
  - T-279
references:
  - T-279
priority: low
type: chore
ordinal: 156001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la API de lectura del registro de auditoría `o-auth/credential` (GraphQL y REST) no tiene consumidores. Los únicos consumidores de la API son el frontend y las apps cliente generadas para el HUB, y ninguno la usa. Aun así, el `.graphql` se mantiene a mano: cada cambio de un campo o de un enum se copia a mano.
Evidencia: `o-auth-credential.graphql` está en `excludedFiles` desde 1917495046 (2026-05-25), porque el YAML no puede declarar «servicio de creación interno sí, transporte de escritura no». En T-279 (2026-10-17) la regeneración no añadió `CLIENT_CREDENTIALS` y hubo que copiarlo a mano, igual que `IMPERSONATION` en 52646d58f. Un grep del frontend, de las plantillas del CLI y de `scripts/` solo encuentra los tipos de `aurora.types.ts`.
Hecho cuando: el schema ya no expone la API de `credential` retirada, el YAML lo declara y la regeneración no la vuelve a crear.

Test command: pnpm --filter aurora-back test src/@api/o-auth/credential/

Files to touch:
- blueprint/o-auth/credential.aurora.yaml
- backend/src/@api/o-auth/credential/
- backend/src/@api/graphql.ts
- frontend/src/app/aurora.types.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Queda medido y anotado en la tarea que ni el frontend ni las apps cliente del HUB consumen la API de credential
- [ ] #2 Queda decidido si se retira solo el GraphQL o también el REST de lectura
- [ ] #3 El YAML declara la retirada y la regeneración no vuelve a crear lo retirado; si el CLI no puede declararlo, la tarea se detiene antes de tocar el generador
- [ ] #4 El schema GraphQL ya no expone OAuthCredential ni sus consultas, y el backend arranca
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Pausada 2026-10-18. Medido (criterio #1): ni frontend/src, ni packages/core-front, ni las plantillas de frontend del CLI usan las 4 consultas GraphQL ni las 3 rutas REST de credential; solo aparecen en aurora.types.ts. Hallazgos: (a) la plantilla del SDL omite cada campo de Query/Mutation cuyo resolver esta en excludedFiles, asi que el YAML puede retirar las consultas y el SDL puede volver a ser generado; (b) el tipo OAuthCredential y OAuthCreateCredentialInput no se pueden retirar del schema desde el YAML: el repositorio y los services de @app los importan de @api/graphql, y la escritura interna (flujos de token -> OAuthCreateCredentialService) los necesita. Motivo de la pausa: el usuario decide auditar toda la superficie de autenticacion (o-auth e iam) en busca de API sin consumidores; esta tarea se reencaja con ese resultado.

Integrada en T-287 (cambio OpenSpec retire-unconsumed-auth-api), decidido con el propietario el 2026-10-18. Se archiva cuando T-287 llegue a main.
<!-- SECTION:NOTES:END -->
