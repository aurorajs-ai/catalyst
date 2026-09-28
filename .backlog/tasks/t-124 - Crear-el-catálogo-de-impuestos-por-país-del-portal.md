---
id: T-124
title: Crear el catálogo de impuestos por país del portal
status: In Progress
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-28 13:01'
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
Hecho cuando: el catálogo existe generado desde sus YAML (impuesto, grupo de impuesto y posición fiscal), con la relación n:m entre impuesto y posición fiscal y con su país.

Test command: pnpm --filter aurora-back test aurora-drizzle-schema

Files to touch:
- cliter/business-partner-portal/tax.aurora.yaml
- cliter/business-partner-portal/tax-group.aurora.yaml
- cliter/business-partner-portal/fiscal-position.aurora.yaml
- cliter/business-partner-portal/CONTEXT.md
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@config/drizzle/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
- frontend/public/i18n/
- packages/cli/src/templates/backend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El YAML de impuesto declara código, nombre, porcentaje, grupo (FK al maestro tax-group, sin nombre copiado), categoría funcional (enum de FacturaDirecta), ámbito compras o ventas (un solo valor), país, externalId (código de impuesto de SAP) y flag de activo; el deducible no está en el maestro
- [x] #2 La relación con common/country es many-to-one y el listado muestra el país
- [x] #3 El módulo operation-type pasa a llamarse fiscal-position con una migración RENAME (tabla, índices y secuencia de row_id), sin DROP ni pérdida de datos, y sin referencias al nombre antiguo fuera de las migraciones
- [x] #4 La relación n:m entre impuesto y posición fiscal sigue el canon m2m con pivote y valida con ajv
- [x] #5 catalyst generate emite backend y frontend sin ficheros .origin pendientes, y pnpm db:check pasa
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
2026-09-28: el propietario reorienta el catálogo. No es un registro legal de tipos por país: refleja los indicadores de impuesto que la empresa ya tiene en SAP, y cada impuesto lleva su código de SAP en externalId. El casado por porcentaje solo propone un impuesto; el revisor puede cambiarlo.

2026-09-28: el propietario adopta el modelo de impuestos de FacturaDirecta (API OpenAPI en app.facturadirecta.com/openapi.json). Dos ejes: taxGroup (qué impuesto es, texto libre) y category (cómo funciona, enum de FacturaDirecta). Ámbito compras/ventas en un solo catálogo. El deducible pasa al desglose de la factura (T-127), como nonDeductible en FacturaDirecta. Tipo de operación pasa a llamarse posición fiscal (fiscal-position), igual que fiscalPosition en FacturaDirecta. Se mantiene la n:m impuesto-posición fiscal como forma configurable de las reglas internas de FacturaDirecta.

2026-09-28 — evidencia de los criterios (commits 25ea361af, 2ab777d8b, 89f576ab7):
#1 tax.aurora.yaml declara code, name, percentage, taxGroupId (many-to-one al maestro tax-group, sin nombre copiado), category (14 valores de FacturaDirecta), scope (PURCHASES o SALES, uno solo), countryId, externalId (código de impuesto de SAP) e isActive; sin campo deducible. Validado con ajv contra aurora-2.0.json.
#2 tax.columns.ts muestra country.name con relation association country; la relación entre BC está en aurora-drizzle-schema.ts y en CROSS_BC_INVENTORY (15 tablas, 22 entradas).
#3 migración 20260928121101_rename-operation-type-and-add-tax: ALTER TABLE, dos ALTER INDEX y ALTER SEQUENCE con RENAME, ningún DROP; grep sin referencias a operation-type fuera de las migraciones.
#4 pivote tax-fiscal-position con el canon de iam/role permissions (PK compuesta, excludedOperations); ajv true.
#5 ningún .origin en el diff; pnpm db:check sin drift.
Test command cambiado a aurora-drizzle-schema (42/42): el anterior, business-partner-portal/tax, no encuentra ningún spec porque los módulos son código generado sin lógica propia.
Revisión: judgment-day con dos jueces en dos rondas (hallazgos verificados y corregidos, re-juicio aprobado) y /code-review medium sin errores de corrección. Espejo del packager regenerado; pnpm test:packager 264/264.

PR abierto: https://github.com/avvale/aurora-catalyst/pull/339

2026-09-28, decisión posterior del propietario: la deducibilidad del IVA no se modela en el portal, ni en el desglose (T-127) ni en la cabecera (T-125). La factura del proveedor no la indica; la decide la contabilidad en SAP. Anula la nota anterior que la llevaba al desglose.
<!-- SECTION:NOTES:END -->
