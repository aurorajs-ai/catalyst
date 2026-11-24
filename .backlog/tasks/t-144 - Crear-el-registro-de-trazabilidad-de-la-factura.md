---
id: T-144
title: Crear el registro de trazabilidad de la factura
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-05 12:27'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-141
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 22001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F14) exige consultar desde la factura todo lo que le ha ocurrido: cambios de estado, reglas y acciones ejecutadas con sus parámetros, envíos a SAP con acuse o error, y archivado. Sustituye a un panel de observabilidad.
Evidencia: PRD IAG7 F14; ningún módulo del portal registra eventos de la factura.
Hecho cuando: la ficha de la factura muestra una línea de tiempo con todos esos eventos, y el historial de estados viene de la máquina de estados.

Test command: pnpm --filter aurora-back test business-partner-portal/purchase-invoice-trace

Files to touch:
- blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-trace/
- backend/src/@api/business-partner-portal/purchase-invoice-trace/
- backend/src/@app/business-partner-portal/shared/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El módulo de traza es hijo de la cabecera y guarda tipo de evento, momento, autor o sistema, y un detalle jsonb
- [x] #2 Un servicio registra el resultado de una ejecución del motor de reglas como una fila por acción, con sus parámetros y su resultado
- [x] #3 La traza no admite update ni delete por la API
- [x] #4 La ficha de la factura muestra en orden temporal la traza propia junto con el historial de estados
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
Evidencia por criterio:
1. blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml:30-65 (purchaseInvoiceHeaderId, eventType RULE_ACTION, accountId nulo = sistema, detail jsonb, createdAt); migración 20261005110025_add-purchase-invoice-trace.
2. purchase-invoice-trace/shared/services/business-partner-portal-purchase-invoice-trace-rules-engine-recorder.service.ts:30-54; spec con 8 tests; e2e con rollback en la transacción del llamador. Lo llama T-135 (criterio #7 de T-135).
3. excludedOperations en el YAML (:76-103); el SDL de la traza solo tiene Query; el e2e comprueba que no hay mutación GraphQL y que create/update/delete REST devuelven 404.
4. purchase-invoice-header-timeline.view.ts:71-118 (une historial y traza, más reciente primero) + componente + tarjeta en la ficha; el historial llega por la relación declarada stateHistories (uno-a-muchos entre BC hacia automation/state-machine-history por itemId, sin tocar automation).

Verificación: unitarios backend 74/74, e2e 11/11, frontend 24/24, tsc back y front 0 errores, ng build OK, Prettier OK en los ficheros escritos a mano (graphql.ts generado ya estaba sin formatear en main), hr:lint-barrels OK, test:packager 289/289.
Puertas: security-review sin hallazgos HIGH/MEDIUM; judgment-day con dos jueces APPROVED (4/4 criterios presentes); code-review medium: solo el desempate por rowId entre secuencias distintas, sin camino hasta T-135 (INFO).

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión: el criterio #2 chocaba con el orden de dependencias (T-135) y la vía del historial (A/B) era decisión del propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #399
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-05 12:27
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
