---
id: T-90
title: Cubrir con tests los huecos que dejó el maestro de ciclos de facturación
status: In Progress
assignee: []
created_date: '2026-09-15 06:25'
updated_date: '2026-09-15 22:17'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-9
dependencies: []
references:
  - T-87
priority: medium
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: varios escenarios del maestro de ciclos están implementados pero nadie los prueba. Una regresión en cualquiera de ellos pasaría desapercibida.

Evidencia: verificación de conformidad de T-87, 2026-09-15. Sin test: el maestro no se ejercita por GraphQL en ningún sitio (alta, listado paginado y código duplicado), y el relleno de datos de la migración solo consta de que se ejecutó una vez contra la base de datos de desarrollo. Además dos tests del sembrador (biller-billing-cycle.seeder.spec.ts:35 y :56) son casi el mismo test con distinto título.

Hecho cuando: un test de aceptación ejercita el maestro de punta a punta, el relleno de la migración tiene prueba, y el sembrador no repite un caso.

Test command: pnpm --filter aurora-back test -- biller

Files to touch:
- backend/test/acceptance/biller/
- backend/src/@app/biller/shared/services/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un test de aceptación crea un ciclo, lo lista paginado y comprueba que un código duplicado se rechaza
- [ ] #2 El relleno de datos de la migración tiene una prueba que falla si deja de mapear los códigos existentes o de asignar GENERAL a los huérfanos
- [x] #3 Los dos tests casi idénticos del sembrador quedan reducidos a los casos que de verdad se distinguen
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Escribir dos tests de aceptacion end-to-end en test/acceptance/biller (crear+paginar+codigo duplicado rechazado por el indice unico, y el relleno COALESCE de la migracion contra una tabla temporal) y reducir a un unico test los dos casi identicos del sembrador. Verificar con el comando unitario declarado en la tarea y con una revision en contexto limpio. El comando e2e necesario para ejecutar los dos tests de aceptacion queda fuera de los permisos de este carril.
<!-- SECTION:PLAN:END -->
