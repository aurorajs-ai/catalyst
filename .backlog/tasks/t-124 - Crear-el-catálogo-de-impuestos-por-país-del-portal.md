---
id: T-124
title: Crear el catálogo de impuestos por país del portal
status: In Progress
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-28 10:08'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies:
  - T-123
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 2001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F6) exige un catálogo de impuestos multi-país para casar los impuestos leídos de una factura. Hoy la factura solo guarda un importe de impuesto plano.
Evidencia: mapa de huecos del 2026-09-18, ningún YAML de cliter/ modela impuestos; purchase-invoice-header solo tiene taxAmount. PRD sección 2, F6.
Hecho cuando: el catálogo existe generado desde su YAML, con su relación n:m con tipos de operación y su país.

Test command: pnpm --filter aurora-back test business-partner-portal/tax

Files to touch:
- cliter/business-partner-portal/tax.aurora.yaml
- backend/src/@app/business-partner-portal/tax/
- backend/src/@api/business-partner-portal/tax/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@app/business-partner-portal/index.ts
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El YAML de impuesto declara código, nombre, porcentaje, grupo (texto libre), categoría funcional (enum de FacturaDirecta), ámbito compras/ventas, país, externalId (código de impuesto de SAP) y flag de activo; el deducible no está en el maestro
- [ ] #2 La relación con common/country es many-to-one y el listado muestra el país
- [ ] #3 El módulo operation-type pasa a llamarse fiscal-position con una migración RENAME, sin DROP ni pérdida de datos, y sin referencias al nombre antiguo fuera de las migraciones
- [ ] #4 La relación n:m entre impuesto y posición fiscal sigue el canon m2m con pivote y valida con ajv
- [ ] #5 catalyst generate emite backend y frontend sin ficheros .origin pendientes, y pnpm db:check pasa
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
2026-09-28: el propietario reorienta el catálogo. No es un registro legal de tipos por país: refleja los indicadores de impuesto que la empresa ya tiene en SAP, y cada impuesto lleva su código de SAP en externalId. El casado por porcentaje solo propone un impuesto; el revisor puede cambiarlo.

2026-09-28: el propietario adopta el modelo de impuestos de FacturaDirecta (API OpenAPI en app.facturadirecta.com/openapi.json). Dos ejes: taxGroup (qué impuesto es, texto libre) y category (cómo funciona, enum de FacturaDirecta). Ámbito compras/ventas en un solo catálogo. El deducible pasa al desglose de la factura (T-127), como nonDeductible en FacturaDirecta. Tipo de operación pasa a llamarse posición fiscal (fiscal-position), igual que fiscalPosition en FacturaDirecta. Se mantiene la n:m impuesto-posición fiscal como forma configurable de las reglas internas de FacturaDirecta.
<!-- SECTION:NOTES:END -->
