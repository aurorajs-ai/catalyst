---
id: T-33
title: Limpiar los elementos null ya guardados en columnas array (post T-29)
status: Done
assignee: []
created_date: '2026-09-09 17:21'
updated_date: '2026-09-12 14:43'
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
- [x] #1 La lista medida de tablas y columnas array con elementos null, con su recuento real vía pnpm db:query, queda escrita en las notas
- [x] #2 Una migración declarativa elimina esos elementos y es idempotente: una segunda ejecución no cambia nada
- [x] #3 Para cada columna afectada queda escrito qué hace la limpieza si el array queda vacío, y si esa columna admite un array vacío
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
2026-09-12 en sesión. AC1: inventario con pnpm db:query de las 13 columnas array del esquema public (13 tablas): 0 filas con elemento null en TODAS hoy, incluida iam_account.d_tenants (12 filas). La fila de 15 elementos que el 2026-09-08 tenía 12 nulos está limpia sin ninguna migración commiteada entre medias: alguien la corrigió con un UPDATE manual sobre la BD de dev. AC2: migración declarativa 0004_remove_null_elements_from_array_columns.sql (mecanismo tools, como 0002): UPDATE iam_account SET d_tenants = array_remove(d_tenants, NULL) WHERE array_position(d_tenants, NULL) IS NOT NULL; idempotente por el WHERE. Solo d_tenants: única columna con incidente documentado. AC3: d_tenants es notNull sin default y el YAML declara el array vacío como estado válido ('empty array indicates no tenant access'), así que array_remove dejando {} es correcto. Sin test unitario: los specs de tools mockean el filesystem y no hay patrón para un .sql concreto; verificación real solo contra BD, prohibida aquí. Suite backend 2241/2241. Revisión: diff de 3 sentencias SQL, verificado inline (semántica de array_position con NULL desde PG 9.5). NO aplicada a la BD compartida: paso humano (activar el registro y run-scripts, o arranque normal).

PR: https://github.com/avvale/aurora-catalyst/pull/163

Corrección: el packager SÍ espeja backend/src/database/migrations (el escritor lo negó sin medir; el drift check de la PR lo cazó). Espejo regenerado y subido.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-12 14:43
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
