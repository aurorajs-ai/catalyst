---
id: T-101
title: Hacer que la suite de aceptación termine sola en integración continua
status: In Progress
assignee: []
created_date: '2026-09-15 22:19'
updated_date: '2026-09-16 05:28'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-9
dependencies: []
references:
  - T-91
  - T-87
priority: medium
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la suite de aceptación no termina. Jest avisa de descriptores abiertos tras arrancar la aplicación completa, y en integración continua el trabajo se queda colgado.

Evidencia: verificación de conformidad de T-87, 2026-09-15. El e2e cierra la aplicación en su afterAll (biller-billing-run-reservation-index.e2e-spec.ts), así que el descriptor vivo lo deja algo que arranca con AppModule y nadie para: candidatos a medir son BullMQ, el planificador y el pool de Postgres. Ni backend/package.json ni backend/test/jest-e2e.json configuran forceExit, y deploy-unified.yml:119 corre esta suite en cada despliegue.

Contexto: esta tarea se separó de T-91 porque necesita otro comando de test. La configuración por defecto de Jest tiene rootDir src y testRegex de .spec.ts, así que no ejecuta la suite de aceptación, que vive en backend/test/ y termina en .e2e-spec.ts. Solo test:e2e la corre.

Aviso: la suite arranca la aplicación entera contra la base de datos compartida, y un slot despachado no migra al arrancar. Si el arranque falla por una migración pendiente, es motivo de needs-guidance, no de cambiar la configuración de la base de datos.

Hecho cuando: la suite de aceptación termina por sí sola, y la causa del descriptor abierto queda identificada, no tapada con forceExit.

Test command: pnpm --filter aurora-back test:e2e -- biller

Files to touch:
- backend/test/
- backend/src/@config/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La suite de aceptación termina por sí sola, sin descriptores abiertos que cuelguen la integración continua
- [ ] #2 El descriptor que quedaba abierto está identificado por nombre en las notas de la tarea, con la salida de --detectOpenHandles como evidencia
- [ ] #3 La suite sigue detectando un fallo real: si se rompe la lógica que cubre, falla
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-16 00:14
---
unnamed-failure
Rama: task/T-101
Log: .backlog/.dispatch/T-101/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---
<!-- COMMENTS:END -->
