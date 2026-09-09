---
id: AU-17
title: >-
  La columna Tenant de supplier-document sale en blanco por una causa aun sin
  medir
status: To Do
assignee: []
created_date: '2026-09-08 15:33'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:business-partner-portal'
milestone: m-3
dependencies: []
references:
  - AU-4.1
priority: medium
type: bug
ordinal: 25000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
AU-4 registro `/business-partner-portal/supplier-document` como el ejemplo del "fallo silencioso": el servidor responde `total: 1` sin ningun error, y la columna Tenant sale en blanco.

AU-4.1 midio que esa explicacion es falsa. `businessPartnerPortalSupplierDocument.tenant` SI esta declarado en `crossBcRelations` (`backend/src/@config/drizzle/aurora-drizzle-schema.ts:196-201`) y `aurora-drizzle-schema.spec.ts:150` lo afirma. La guarda `assertKnownRelations` valida siempre y no puede callar para una tabla real del schema fusionado. Por tanto la relacion se resuelve, y la columna en blanco tiene OTRA causa.

Hipotesis pendientes de medir, en orden de coste:
1. `tenantId` nulo en esa fila concreta. Se descarta o se confirma con una consulta de solo lectura.
2. Build del backend anterior al arreglo de `crossBcRelations`, es decir, el codigo servido no incluye la fusion.
3. La relacion resuelve, pero el fragmento GraphQL o la columna del listado leen una ruta distinta del campo.

Esta tarea NO cambia la guarda de la capa de datos. Su entregable es la causa, medida, y el arreglo que se derive de ella. Mientras no se sepa, AU-4.3 no puede clasificar este modulo.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/business-partner-portal/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La causa de la columna en blanco esta identificada con una medicion reproducible, no con una lectura
- [ ] #2 La columna Tenant de supplier-document muestra el dato, o desaparece porque el dato no existe; en blanco no es un resultado aceptable
- [ ] #3 Si la causa afecta a otras relaciones del bloque crossBcRelations, el alcance real queda escrito en las notas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
