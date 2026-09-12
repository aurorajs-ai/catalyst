---
id: T-33
title: Limpiar los elementos null ya guardados en columnas array (post T-29)
status: In Progress
assignee: []
created_date: '2026-09-09 17:21'
updated_date: '2026-09-12 12:58'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:database'
dependencies: []
references:
  - T-29
priority: medium
type: bug
ordinal: 17812.5
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las filas que ya guardan un elemento null dentro de una columna array rompen su propia lectura GraphQL. Si el SDL declara [ID!]!, un solo elemento null anula el objeto entero, con HTTP 200 y el detalle en errors.
Evidencia: iam_account.d_tenants medido el 2026-09-08 en AU-2 con 12 nulos de 15. T-29 (PR #122) cerró la entrada y no tocó lo ya guardado. El worker mide el alcance con pnpm db:query (T-9, concedido al carril frontier); no lo adivina.
Hecho cuando: existe una migración declarativa e idempotente que limpia los elementos null de toda columna array afectada, con la lista medida de tablas y columnas y su recuento real. Para cada columna queda escrito qué hace la limpieza si el array queda vacío y si esa columna admite un array vacío.

Artefactos nuevos permitidos: ninguno.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/database/migrations/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La lista medida de tablas y columnas array con elementos null, con su recuento real vía pnpm db:query, queda escrita en las notas
- [ ] #2 Una migración declarativa elimina esos elementos y es idempotente: una segunda ejecución no cambia nada
- [ ] #3 Para cada columna afectada queda escrito qué hace la limpieza si el array queda vacío, y si esa columna admite un array vacío
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
