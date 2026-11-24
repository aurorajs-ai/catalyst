---
id: T-87
title: >-
  Modelar el ciclo de facturación como maestro y eliminar el registro de
  periodos
status: Done
assignee: []
created_date: '2026-09-14 18:00'
updated_date: '2026-09-15 16:09'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:biller'
milestone: m-9
dependencies: []
priority: high
type: feature
ordinal: 98500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el ciclo de facturación es un grupo de clientes, pero hoy vive como un código varchar suelto en dos sitios (customer.billingCycle y billing-run.cycle), casados por igualdad de cadena. No hay maestro, no hay clave ajena y nadie valida el código. Además el módulo billing-period no es un maestro: es un semáforo cuya fila única por periodo impide facturar dos ciclos distintos del mismo mes.

Evidencia: biller-cycle-worker.ts:99 selecciona la población con billingCycle = run.cycle. biller-launch-billing-run-billing-run.handler.ts:54 filtra el registro solo por period e ignora el ciclo. biller-cancel-billing-run-billing-run.handler.ts:120 borra el registro por period, de modo que anular un ciclo soltaría la reserva de otro. El PRD (.backlog/docs/beep-and-drive/PRD_Facturador_BipDrive_PoC.md, 5.4.3) fija "un periodo, una ejecución vigente"; la transcripción de requisitos (min 29:31) demuestra que producción tiene varios ciclos por mes.

Hecho cuando: el ciclo es un maestro relacionado por clave ajena, la reserva del mes vive en la propia ejecución mediante una columna vaciable con índice único compuesto, y el módulo billing-period desaparece de YAML, backend y frontend.

Diseño acordado en sesión: la ejecución gana una columna de periodo reservado, nulo permitido, con indexFields sobre (periodo reservado, ciclo). Postgres ignora las filas con nulo en un índice único, así que el histórico de ejecuciones falladas y anuladas convive sin chocar. El índice debe quedarse con el comportamiento NULLS DISTINCT por defecto.

Artefactos nuevos permitidos: el módulo biller/billing-cycle con el agregado BillerBillingCycle (consentido por el desarrollador en sesión, 2026-09-14).

Nota de ejecución: la corrección del PRD vive bajo .backlog/, ruta prohibida para el despachador, así que esa parte se hace en sesión interactiva y no se declara abajo.

Test command: pnpm --filter aurora-back test -- biller

Files to touch:
- blueprint/biller/
- backend/src/@app/biller/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/biller/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe el módulo biller/billing-cycle con el agregado BillerBillingCycle (código único, nombre, marca de activo), generado desde su YAML
- [x] #2 Un seeder siembra los ciclos C01 y GENERAL si faltan, siguiendo el precedente de BillerTariffSeeder
- [x] #3 BillerCustomer referencia el maestro por clave ajena obligatoria en lugar del varchar billingCycle, y los clientes sin ciclo migran a GENERAL sin pérdida
- [x] #4 BillerBillingRun referencia el maestro por clave ajena obligatoria en lugar del varchar cycle
- [x] #5 BillerBillingRun lleva una columna de periodo reservado con nulo permitido, y un índice único compuesto sobre (periodo reservado, ciclo) declarado con indexFields
- [x] #6 La reserva se vacía cuando la ejecución falla y cuando se anula el mes, y se conserva cuando completa
- [x] #7 Lanzar un periodo y ciclo ya reservado se rechaza distinguiendo en curso de ya facturado; dos ciclos distintos del mismo periodo se facturan a la vez
- [x] #8 La anulación actúa solo sobre la ejecución anulada y deja de borrar por periodo (corrige biller-cancel-billing-run-billing-run.handler.ts:120)
- [x] #9 El worker CYCLE selecciona la población por la clave ajena del ciclo, no por igualdad de cadena
- [x] #10 El módulo billing-period desaparece por completo: YAML, locks, módulo backend, permisos sembrados, relaciones, módulo frontend, navegación y rutas
- [x] #11 Una migración elimina la tabla biller_billing_period
- [x] #12 El panel resuelve el estado del mes contra la ejecución reservada, sin consultar el registro eliminado (sustituye findPeriodRegistry)
- [x] #13 El desplegable de ciclos del panel lee el maestro en lugar de derivar los valores distintos del maestro de clientes (sustituye resolveDistinctCycles)
- [x] #14 BR-BILLER-009 se actualiza al nuevo invariante y blueprint/biller/CONTEXT.md refleja el modelo resultante, incluida la corrección de D16: indexFields sí declara índices compuestos
- [x] #15 El PRD del backlog se corrige en 5.4.3 y 5.4.4 para recoger la reserva por periodo y ciclo y la desaparición del registro de periodos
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
## Evidencia de los criterios de aceptación

- #1 blueprint/biller/billing-cycle.aurora.yaml (moduleName billing-cycle, code con index unique) y el módulo generado en backend/src/@app/biller/billing-cycle/.
- #2 backend/src/@app/biller/shared/services/biller-billing-cycle.seeder.ts y .seed.ts con los ids fijos de C01 y GENERAL; 4 tests en biller-billing-cycle.seeder.spec.ts.
- #3 biller-drizzle-customer.schema.ts:30 billing_cycle_id NOT NULL; la migración 20260914212920 asigna GENERAL a los clientes sin código. Matiz: la integridad vive en la aplicación, sin restricción de clave ajena en Postgres, por la convención avoidConstraint del contexto.
- #4 biller-drizzle-billing-run.schema.ts:25 billing_cycle_id NOT NULL, con el mismo matiz que el criterio 3.
- #5 blueprint/biller/billing-run.aurora.yaml:44-50 reservedPeriod char(6) nulo, con indexFields sobre reservedPeriod y billingCycleId; índice verificado en la base de desarrollo.
- #6 biller-billing-run-rollup.service.ts:104 vacía la reserva al fallar; biller-cancel-billing-run-billing-run.handler.ts:153 al anular; al completar no se toca.
- #7 Handler de lanzamiento con los dos rechazos por el estado de la ejecución que reserva; test de aceptación contra Postgres real en backend/test/acceptance/biller/biller-billing-run-reservation-index.e2e-spec.ts.
- #8 El handler de anulación ya no borra por periodo; libera solo la reserva de la ejecución anulada.
- #9 biller-cycle-worker.ts:106 filtra por billingCycleId.
- #10 Sin YAML, sin locks, sin módulos de backend ni de frontend, y cero referencias en seed, rutas y navegación.
- #11 Migración 20260914212920, línea 79: DROP TABLE biller_billing_period.
- #12 billing-run-control.service.ts:161 findReservingRun; findPeriodRegistry ya no existe en frontend/src.
- #13 billing-run-control.service.ts:187 getActiveCycles; resolveDistinctCycles ya no existe en frontend/src.
- #14 BR-BILLER-009, 010 y 027 derogadas con su sucesora nombrada; nuevas BR-BILLER-028 a 031 activas; validación del catálogo con 0 errores y 0 avisos. CONTEXT.md:102 corrige D16. Matiz: el catálogo no edita reglas, las deroga y crea sucesoras.
- #15 doc-1 del backlog, 5.4.3 punto 3 y tabla 5.4.4, más CA-13 y CA-14.

Verificación final: backend 42 suites y 322 tests, compilación en 0, catálogo válido, schema sin deriva.

## Registro de ejecución

- **Modo:** supervisada — cambio Complex con decisiones de diseño abiertas y una migración aplicada a la base compartida, que exigían al desarrollador en cada paso
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 11 — tipo: otra
- **Fallos de entorno:** cuota
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #214
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 16:09
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
