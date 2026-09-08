---
id: AU-4.1
title: >-
  Medir que decide entre el fallo ruidoso y el silencioso de una relacion
  cruzada
status: In Progress
assignee: []
created_date: '2026-09-08 12:57'
updated_date: '2026-09-08 13:00'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:framework'
dependencies: []
references:
  - docs/PRD-RELACIONES-CRUZADAS.md
parent_task_id: AU-4
priority: high
type: spike
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
AU-4 midio DOS comportamientos distintos ante la MISMA incoherencia: un agregado pide una relacion hacia otro bounded context, que la capa de datos no puede resolver.

- Ruidoso: `/biller/billing-run` con `relations: { launchedByAccount: true }`. El servidor rechaza la consulta entera con `Unknown relation`. Cero filas.
- Silencioso: `/business-partner-portal/supplier-document` con `relations: { tenant: true, ... }`. El servidor responde `total: 1` sin ningun error y la columna sale en blanco.

Que decide cual de los dos toca NO esta identificado. Mientras no se sepa, cuantas de las 30 referencias cruzadas revientan y cuantas callan es una conjetura, y AU-4.3 no tiene tamano conocido.

Hipotesis a CONFIRMAR O REFUTAR CON UNA MEDICION, no con una lectura: `assertKnownRelations` (`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:358`) empieza con `if (!tableRelations) return;`. Si el registro de relaciones no resuelve la tabla del agregado, la comprobacion se salta entera y la relacion desconocida se ignora. La misma guarda aparece en la linea 221 devolviendo `this.relationJoins`.

Esta subtarea NO arregla nada. Su entregable es conocimiento: la regla que decide, escrita, y las 30 referencias clasificadas.

Test command: pnpm --filter @aurorajs.dev/core-back test -- drizzle-base.repository

Files to touch:
- packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La regla que decide entre el fallo ruidoso y el silencioso esta confirmada con una medicion reproducible, no con una lectura del codigo
- [ ] #2 Las 30 referencias cruzadas estan clasificadas en los dos grupos, y el reparto queda escrito en las notas de la subtarea
- [ ] #3 Existe una prueba que reproduce el modo silencioso y que falla si la comprobacion vuelve a saltarse
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
