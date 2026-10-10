---
id: T-135
title: Inscribir en el motor de reglas los campos y acciones de la factura
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-10 14:08'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-17
dependencies:
  - T-134
  - T-141
  - T-142
  - T-136
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 13001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor de reglas no conoce la factura. El portal debe inscribir qué campos se comparan y qué acciones existen: borrar, aprobar, pasar a estado y asociar a proveedor por equivalencia de CIF.
Evidencia: PRD IAG7 F8, elementos a comparar y acciones.
Hecho cuando: una regla configurada sobre una factura se evalúa y sus acciones se ejecutan tras la identificación y tras cada corrección manual.

Test command: pnpm --filter aurora-back test business-partner-portal/purchase-invoice-header

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@app/business-partner-portal/shared/
- backend/src/@bridges/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los campos de la factura y del proveedor, y la existencia del proveedor, están inscritos como elementos comparables
- [x] #2 Las acciones borrar, aprobar, pasar a estado y asociar a proveedor están inscritas y cada una tiene test propio
- [x] #3 Asociar a proveedor se ejecuta antes que las reglas que dependen del proveedor, con test de orden
- [x] #4 Guardar una corrección manual re-evalúa la factura y re-ejecuta las acciones
- [x] #5 La acción asociar a proveedor repite la copia de los datos fiscales del proveedor en la cabecera
- [x] #6 La condición SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY de T-136 está en la declaración de entidad de la factura
- [x] #7 Cada ejecución del motor sobre la factura se registra con el servicio de traza de T-144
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
Nota de T-142 (2026-10-06): T-142 divide la identificación en «resolver» y «veredicto». Las reglas de asociación a proveedor por equivalencia de CIF se insertan ENTRE los dos (PRD F8). El veredicto no envía el aviso SUPPLIER_TIN_MISMATCH cuando una regla de equivalencia explica la divergencia.

## Evidencia de los criterios de aceptación

Rutas bajo `backend/src/@app/business-partner-portal/`.

- **#1** `purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts`: campos de la cabecera, del proveedor (leídos del estado persistido), `SUPPLIER_EXISTS` (`true` o `null`, para que «existe / no existe» funcionen) y `STATE`. Test: «registers invoice fields, supplier fields, supplier existence and the T-136 condition as comparable fields».
- **#2** Acciones `DELETE`, `APPROVE` (transición automática a `READY_TO_SEND`), `ASSOCIATE_TO_SUPPLIER` (parámetro `supplierExternalId`) y `MOVE_TO_STATE` por el enlace `stateMachine`; cada una con su bloque de tests en `...rules-engine.registration.spec.ts`.
- **#3** El orden lo da la prioridad configurada; los campos del proveedor se leen del estado persistido. Test: «every supplier-dependent condition sees, through the SAME stale item, the supplier an earlier ASSOCIATE_TO_SUPPLIER wrote».
- **#4** Cada guardado del handler de actualización ejecuta solo el motor (`...update-purchase-invoice-header-by-id.handler.ts`); la liberación de una factura bloqueada ejecuta la identificación completa, que incluye el motor una vez. Tests: bloque «re-evaluation of the rules after a manual correction».
- **#5** `ASSOCIATE_TO_SUPPLIER` repite la copia con el servicio de copia del maestro (origen `RULES_ENGINE`). Test: «finds the supplier by externalId among SUPPLIER partners, writes businessPartnerId with the copied fiscal data and the copy trace, all through the action options».
- **#6** `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY` entra por `field()` del servicio de T-136. Test: «SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY is the T-136 condition, resolved from the persisted supplier».
- **#7** `...rules-evaluation.service.ts`: evaluación y grabador de traza de T-144 en una sola transacción; efectos de estado tras el commit. Test: «evaluates and records the trace inside ONE transaction, with the same transaction options (criterion 7)».

Verificación: `pnpm --filter aurora-back test business-partner-portal automation` → 110 ficheros, 1319 tests en verde; sonda `test/app.e2e-spec.ts` en verde; `pnpm br:validate` 0 errores, 0 avisos; Prettier limpio; `hr:lint-barrels` sin avisos nuevos del diff.

Decisiones del propietario (2026-10-09/10): aprobar = mover a `READY_TO_SEND`; al guardar una corrección solo corre el motor; el parámetro de asociación guarda el `externalId`; una acción de estado salta duplicados e impuestos y quien configura las reglas responde de sus efectos. Reglas de negocio: nueva BR-BPP-PURCHASE-INVOICE-HEADER-013; BR-005 derogada y sustituida por BR-014; casos nuevos en BR-006, BR-007 y BR-008.

## Registro de ejecución

- **Modo:** supervisada — el propietario la trabajó en sesión con /task y decidió cuatro puntos de diseño abiertos
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #433
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-02 11:33
---
T-136 dejó la condición declarada sin inscribir, con un comentario que asigna su inscripción a esta tarea. T-137 y T-138 añaden después sus acciones a esta misma declaración.
---

created: 2026-10-10 14:08
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
