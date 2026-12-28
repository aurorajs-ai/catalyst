---
id: T-90
title: Cubrir con tests los huecos que dejó el maestro de ciclos de facturación
status: Done
assignee: []
created_date: '2026-09-15 06:25'
updated_date: '2026-09-15 23:34'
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
ordinal: 12500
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
- [x] #1 Un test de aceptación crea un ciclo, lo lista paginado y comprueba que un código duplicado se rechaza
- [x] #2 El relleno de datos de la migración tiene una prueba que falla si deja de mapear los códigos existentes o de asignar GENERAL a los huérfanos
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

Sesion supervisada, 2026-09-16. Los dos ficheros e2e que dejo el intento headless no se habian ejecutado nunca y ninguno pasaba. Corregido el comando de test de la tarea (el declarado era el unitario, asi que el carril nunca concedio permiso para correr los de aceptacion) y arreglados los dos fallos reales:

- biller-billing-cycle-backfill.e2e-spec.ts no arrancaba: le faltaba el mock de AuroraHubConsumerAdapter, asi que la cadena jwks-rsa -> jose llegaba a jest como ESM sin transformar.
- biller-billing-cycle.e2e-spec.ts esperaba el error crudo de Postgres en el caso del codigo duplicado. DrizzleBaseRepository.mapUniqueConstraintError mapea el SQLSTATE 23505 a ConflictException con translation y params, asi que la asercion pasa a leer ese payload.

Una revision en contexto limpio con shell, en dos rondas, midio cada afirmacion. Hallazgo bloqueante de la primera ronda: el test del relleno COPIABA el SQL de la migracion, asi que romper migration.sql lo dejaba en verde y el criterio 2 no se cumplia. Reescrito para leer el statement del propio fichero, reorientarlo a una tabla probe y ejecutarlo; el selector exige tabla y columna asignada porque biller_billing_run se actualiza dos veces en esa migracion. Cubre ahora los dos lados y el codigo vacio.

Segunda ronda: el test seguia sin ver que el paso 2 dejara de crear la fila GENERAL, porque resolvia los ids contra el maestro vivo. Anadido un test que lee del statement el codigo de reserva y exige que el INSERT del paso 2 lo declare.

Evidencia de AC1: pnpm --filter aurora-back test:e2e -- biller en verde, 3 suites y 7 tests. Anular el filtro en BillerPaginateBillingCyclesService deja el listado en rojo (toHaveLength). El rechazo del duplicado lo emite el indice unico de Postgres, no codigo de aplicacion: el unico chequeo en aplicacion es por id y el test usa otro id a proposito.

Evidencia de AC2: quitar el segundo brazo del COALESCE en migration.sql deja 2 tests en rojo. Renombrar GENERAL en el INSERT del paso 2 deja 1 test en rojo. Ambas mutaciones revertidas.

Evidencia de AC3: pnpm --filter aurora-back test -- biller en verde, 42 suites y 334 tests.

Riesgos asumidos, medidos y no arreglados:
- El selector de statements cuenta chunks, no sentencias. Si alguien funde dos statements quitando un statement-breakpoint, el chunk casaria y el segundo UPDATE correria contra la tabla real. Hoy el dano es de cero filas: ambas columnas billing_cycle_id son NOT NULL y el WHERE IS NULL no casa nada.
- Un statement posterior que deshiciera el relleno no lo ve el selector, que fija UNA sentencia y no el efecto neto del fichero.
- Los dos tests de biller-billing-cycle.e2e-spec.ts dependen del orden: el segundo necesita la fila que crea el primero. Normal en una suite e2e.

Condicion preexistente, no de este diff: correr UNA sola suite e2e deja jest colgado. El hermano biller-billing-run-reservation-index.e2e-spec.ts, ya en main, lo reproduce igual. Con el patron biller completo jest mata los workers y el comando termina.

Aviso para quien corra estos tests: arrancar el AppModule completo regenera backend/src/@api/graphql.ts sin formatear. Hay que revertirlo antes de commitear.

## Registro de ejecución

- **Modo:** supervisada — el intento headless no podía ejecutar sus propios tests: los criterios exigen tests de aceptación y el comando declarado en la tarea era el unitario, que es el único permiso Bash que el carril concede
- **Resultado del intento 1:** Blocked (needs-guidance: los dos ficheros e2e quedaron escritos pero nunca ejecutados)
- **Rondas de corrección:** 2 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: respuesta a Blocked
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-90/intento-1 | PR #226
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

created: 2026-09-15 23:34
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
