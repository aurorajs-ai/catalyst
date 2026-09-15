---
id: T-90
title: Cubrir con tests los huecos que dejó el maestro de ciclos de facturación
status: In Progress
assignee: []
created_date: '2026-09-15 06:25'
updated_date: '2026-09-15 22:24'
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

Test command: pnpm --filter aurora-back test:e2e -- biller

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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1 y AC2: se crearon backend/test/acceptance/biller/biller-billing-cycle.e2e-spec.ts (crea un ciclo, lo pagina, y verifica que un segundo ciclo con el mismo codigo es rechazado por el indice unico real biller_billing_cycle_code, error Postgres 23505) y biller-billing-cycle-backfill.e2e-spec.ts (replica el UPDATE con COALESCE del paso 4 de la migracion 20260914212920_add-biller-billing-cycle-master contra una tabla temporal, con un codigo conocido, uno desconocido y uno nulo, verificando que los dos ultimos caen en GENERAL). Una revision en contexto limpio confirmo que los handlers, el indice y la logica SQL usados coinciden con el codigo real y que ningun test es tautologico. No pude ejecutar estos dos archivos: requieren pnpm --filter aurora-back test:e2e -- biller, comando fuera de la lista de permisos de este carril (solo pnpm --filter aurora-back test:* figura en el allow list). El intento fue denegado tanto al agente que escribio los tests como a mi mismo al probarlo de forma directa. Quedan sin marcar como hechos hasta que alguien con permisos mas amplios corra ese comando contra Postgres real y confirme el resultado.

AC3: se edito backend/src/@app/biller/shared/services/biller-billing-cycle.seeder.spec.ts. Se elimino el test recreates a single deleted default, que repetia exactamente las mismas aserciones que el test creates the missing default para el mismo escenario, y se incorporo en el test que queda la asercion util not toHaveBeenCalledWith que aportaba el eliminado. Evidencia: pnpm --filter aurora-back test -- biller paso completo, 42 suites y 334 tests, sin fallos. El diff tambien fue revisado en contexto limpio sin hallazgos.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 22:18
---
needs-guidance
He terminado el trabajo posible en esta sesión. Resumen:

**Hecho:**
- Creé `biller-billing-cycle.e2e-spec.ts`. Este test crea un ciclo, lo lista paginado, y comprueba que un código duplicado es rechazado por el índice único real de Postgres.
- Creé `biller-billing-cycle-backfill.e2e-spec.ts`. Este test repite la lógica COALESCE del paso 4 de la migración, contra una tabla temporal. Comprueba el mapeo de un código conocido, uno desconocido, y uno nulo.
- Edité `biller-billing-cycle.seeder.spec.ts`. Borré el test duplicado y conservé la aserción útil en el test que queda.
- Una revisión en contexto limpio confirmó los tres archivos. No encontró defectos. Confirmó conformidad total con los tres criterios de aceptación.
- Marqué el criterio #3 como cumplido, con evidencia: `pnpm --filter aurora-back test -- biller` pasó completo (334 tests).

**Bloqueo:**
Los criterios #1 y #2 exigen tests de aceptación reales. Estos tests solo corren con `pnpm --filter aurora-back test:e2e -- biller`. Este comando está fuera de la lista de permisos de este carril. Lo intenté dos veces (el agente escritor y yo mismo) y ambas veces el sistema lo denegó. No puedo producir evidencia real de ejecución para estos dos criterios.

No los marqué como cumplidos. Dejé la pregunta y el contexto completo en las notas de la tarea. El código está escrito y revisado, pero sin ejecución real contra Postgres, no lo doy por hecho.

status: needs-guidance
Rama: task/T-90
Log: .backlog/.dispatch/T-90/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-15 22:24
---
Comando de test corregido: los criterios #1 y #2 exigen tests de aceptación, que solo corren con test:e2e. El comando declarado era el unitario, así que el carril nunca concedió permiso para ejecutarlos. Se retoma en sesión supervisada.
---
<!-- COMMENTS:END -->
