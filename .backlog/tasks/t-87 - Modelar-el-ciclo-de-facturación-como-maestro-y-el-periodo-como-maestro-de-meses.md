---
id: T-87
title: >-
  Modelar el ciclo de facturación como maestro y eliminar el registro de
  periodos
status: In Progress
assignee: []
created_date: '2026-09-14 18:00'
updated_date: '2026-09-14 19:31'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:biller'
milestone: m-9
dependencies: []
priority: high
type: feature
ordinal: 78000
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
- cliter/biller/
- backend/src/@app/biller/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/biller/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe el módulo biller/billing-cycle con el agregado BillerBillingCycle (código único, nombre, marca de activo), generado desde su YAML
- [ ] #2 Un seeder siembra los ciclos C01 y GENERAL si faltan, siguiendo el precedente de BillerTariffSeeder
- [ ] #3 BillerCustomer referencia el maestro por clave ajena obligatoria en lugar del varchar billingCycle, y los clientes sin ciclo migran a GENERAL sin pérdida
- [ ] #4 BillerBillingRun referencia el maestro por clave ajena obligatoria en lugar del varchar cycle
- [ ] #5 BillerBillingRun lleva una columna de periodo reservado con nulo permitido, y un índice único compuesto sobre (periodo reservado, ciclo) declarado con indexFields
- [ ] #6 La reserva se vacía cuando la ejecución falla y cuando se anula el mes, y se conserva cuando completa
- [ ] #7 Lanzar un periodo y ciclo ya reservado se rechaza distinguiendo en curso de ya facturado; dos ciclos distintos del mismo periodo se facturan a la vez
- [ ] #8 La anulación actúa solo sobre la ejecución anulada y deja de borrar por periodo (corrige biller-cancel-billing-run-billing-run.handler.ts:120)
- [ ] #9 El worker CYCLE selecciona la población por la clave ajena del ciclo, no por igualdad de cadena
- [ ] #10 El módulo billing-period desaparece por completo: YAML, locks, módulo backend, permisos sembrados, relaciones, módulo frontend, navegación y rutas
- [ ] #11 Una migración elimina la tabla biller_billing_period
- [ ] #12 El panel resuelve el estado del mes contra la ejecución reservada, sin consultar el registro eliminado (sustituye findPeriodRegistry)
- [ ] #13 El desplegable de ciclos del panel lee el maestro en lugar de derivar los valores distintos del maestro de clientes (sustituye resolveDistinctCycles)
- [ ] #14 BR-BILLER-009 se actualiza al nuevo invariante y cliter/biller/CONTEXT.md refleja el modelo resultante, incluida la corrección de D16: indexFields sí declara índices compuestos
- [ ] #15 El PRD del backlog se corrige en 5.4.3 y 5.4.4 para recoger la reserva por periodo y ciclo y la desaparición del registro de periodos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
