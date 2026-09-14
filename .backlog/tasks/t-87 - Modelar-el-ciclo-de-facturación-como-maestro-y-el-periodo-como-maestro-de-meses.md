---
id: T-87
title: >-
  Modelar el ciclo de facturación como maestro y el periodo como maestro de
  meses
status: To Do
assignee: []
created_date: '2026-09-14 18:00'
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
Problema: el ciclo de facturación es un grupo de clientes, pero hoy vive como un código varchar suelto en dos sitios (customer.billingCycle y billing-run.cycle), casados por igualdad de cadena. No hay maestro, no hay clave ajena y nadie valida el código. Además billing-period es un semáforo que se borra, no un maestro de meses: su fila única por periodo bloquea facturar dos ciclos distintos del mismo mes.

Evidencia: biller-cycle-worker.ts:99 selecciona la población con billingCycle = run.cycle. biller-launch-billing-run-billing-run.handler.ts:54 filtra el registro solo por period e ignora el ciclo, y el índice único está en la base de datos (migrations/drizzle/20260904235448_add-biller-billing-run-pipeline/migration.sql:122).

Hecho cuando: el ciclo es un maestro relacionado por clave ajena, billing-period es un maestro permanente de meses con N ejecuciones colgando, y la reserva de facturación es por la pareja periodo + ciclo.

Artefactos nuevos permitidos: el módulo biller/billing-cycle con el agregado BillerBillingCycle (consentido por el desarrollador en sesión, 2026-09-14).

Test command: pnpm --filter aurora-back test -- biller

Files to touch:
- cliter/biller/
- backend/src/@app/biller/
- backend/src/database/migrations/drizzle/
- frontend/src/app/modules/biller/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe el módulo biller/billing-cycle con el agregado BillerBillingCycle generado desde su YAML, con código único, nombre y marca de activo
- [ ] #2 BillerCustomer referencia el maestro por clave ajena (billingCycleId) en lugar del varchar billingCycle, y los códigos existentes se migran a filas del maestro sin pérdida
- [ ] #3 BillerBillingRun referencia el maestro por clave ajena en lugar del varchar cycle
- [ ] #4 BillerBillingPeriod es un maestro permanente de meses: su fila no se borra cuando una ejecución falla o se anula
- [ ] #5 BillerBillingRun referencia su periodo por clave ajena, de modo que un periodo lista sus N ejecuciones sin agrupar por cadena
- [ ] #6 El lanzamiento reserva la pareja periodo + ciclo: dos ciclos distintos del mismo mes se facturan a la vez, y el mismo ciclo del mismo mes se rechaza con su mensaje actual
- [ ] #7 La unicidad de la pareja la garantiza un índice único en base de datos, no solo la comprobación del handler
- [ ] #8 El worker CYCLE selecciona la población por la clave ajena del ciclo, no por igualdad de cadena
- [ ] #9 BR-BILLER-009 se actualiza al nuevo invariante y cliter/biller/CONTEXT.md describe el modelo resultante
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
