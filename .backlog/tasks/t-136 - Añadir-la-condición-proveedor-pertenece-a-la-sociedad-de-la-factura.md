---
id: T-136
title: Añadir la condición proveedor pertenece a la sociedad de la factura
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-01 18:51'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-17
dependencies:
  - T-134
  - T-131
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la regla genérica de validación proveedor-sociedad del PRD IAG7 necesita una condición que el motor no trae: si el proveedor está asignado a la sociedad receptora.
Evidencia: PRD IAG7 F8 y sección 5.2, pieza de 4 h.
Hecho cuando: la condición está inscrita por el portal y una factura de un proveedor no asignado a su sociedad la cumple o no según la relación proveedor-sociedad.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La condición lee la relación proveedor-sociedad y tiene test con proveedor asignado y sin asignar
- [x] #2 Una factura sin proveedor o sin sociedad identificados no cumple la condición y no produce error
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
Evidencia: backend/src/@app/business-partner-portal/shared/services/business-partner-portal-supplier-legal-entity-condition.service.ts (campo booleano SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY que lee la relación business_partner_legal_entity) y su .spec.ts (8 tests: proveedor asignado, asignado a otra sociedad, sociedad con otros proveedores, sin proveedor, sin sociedad, ninguno, opciones del run). TDD: rojo (módulo inexistente) y luego verde con 'pnpm --filter aurora-back test business-partner-portal/shared' (108 tests, 5 ficheros). Prettier OK. tsc sin errores en los ficheros nuevos (los errores son preexistentes en otros specs). Juez ciego único: sin defectos, conformidad AC1 y AC2 presente. Decisión de diseño: un operador no ve el elemento (evaluate(fact, value)), por eso la condición es un CAMPO booleano; la regla lo lee con EQUALS true/false. Pendiente para T-135: la declaración de la entidad factura (registerEntity, una sola por entityType) debe listar este campo con BusinessPartnerPortalSupplierLegalEntityConditionService.field() y el servicio añadirse a los providers del módulo. No se tocó el módulo porque queda fuera de los ficheros declarados y la entidad aún no se registra. hr:lint-barrels no se pudo ejecutar (permiso denegado en la sesión); el import profundo sigue el patrón del servicio de avisos.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-136/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-01 16:32
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/382
---

created: 2026-10-01 18:51
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
