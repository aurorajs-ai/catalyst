---
id: T-127
title: Crear el desglose de impuestos por tipo de la factura
status: Done
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-30 08:23'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies:
  - T-124
  - T-125
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 5001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F6 y F10) muestra y envía a SAP una tabla de impuestos por tipo, con base imponible y cuota. La cabecera solo guarda un total de impuestos.
Evidencia: mapa de huecos del 2026-09-18, ningún módulo modela el desglose; purchase-invoice-header solo tiene taxAmount.
Decisión del propietario (2026-09-28, sesión de T-124): la factura es un documento histórico y guarda lo que dice el papel aunque el impuesto no case con el catálogo; la FK al catálogo es opcional. El SAP de IAG7 deduce el indicador de impuesto con la sociedad y el porcentaje, por eso el porcentaje tiene que estar en el desglose. La deducibilidad del IVA no se refleja en el portal: la factura del proveedor no la indica y la decide la contabilidad en SAP (desviación consciente del PRD F6/F10).
Hecho cuando: existe un módulo hijo de la cabecera con una fila por impuesto de la factura: su porcentaje, su base, su cuota, su texto impreso y la FK opcional al catálogo.

Test command: pnpm --filter aurora-back test business-partner-portal/purchase-invoice-tax-breakdown

Files to touch:
- blueprint/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-tax-breakdown/
- backend/src/@api/business-partner-portal/purchase-invoice-tax-breakdown/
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
- [x] #1 El módulo tiene relación many-to-one con la cabecera, y taxId many-to-one al catálogo de impuestos que puede quedar vacío cuando el impuesto leído no casa
- [x] #2 Cada fila guarda percentage, base, amount (cuota) y label (texto que imprime la factura), sin depender de la FK al catálogo; no hay ningún campo de deducibilidad
- [x] #3 La cabecera declara la relación one-to-many hacia el desglose
- [x] #4 catalyst generate emite backend y frontend sin ficheros .origin pendientes, y pnpm db:check pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Módulo purchase-invoice-tax-breakdown generado con el CLI, copiando la forma de purchase-invoice-position-tax más el campo base.
- AC1: purchase-invoice-tax-breakdown.aurora.yaml:30-41 (purchaseInvoiceHeaderId, many-to-one, nullable: false) y :44-57 (taxId, many-to-one a FiscalTax, nullable: true); migration.sql: purchase_invoice_header_id uuid NOT NULL, tax_id uuid.
- AC2: YAML :60-89 con label varchar(128), percentage numeric(5,2), base numeric(12,2) y amount numeric(12,2), todos independientes de taxId; sin campo de deducibilidad.
- AC3: purchase-invoice-header.aurora.yaml:305-317 declara taxBreakdowns one-to-many.
- AC4: catalyst generate back y front sin .origin pendientes (los 4 .origin se rechazaron porque solo quitaban personalizaciones); pnpm db:check: Sin drift. Migración 20260930072849_add-purchase-invoice-tax-breakdown.
Espejo del packager regenerado con publish.mjs. Tipos de backend y frontend sin errores. El comando de test declarado no encuentra ficheros: el módulo es generado y no tiene specs. El spec 'exactly five aggregates declare a masked property' falla igual en main (agregados del BC fixture); fuera de alcance.
Verificación: judgment-day con dos jueces (hay migración): 1 WARNING real (espejo) y 1 SUGGESTION (comentario), corregidos; re-juicio aprobado. /code-review medium sin hallazgos.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #362

## Registro de ejecución

- **Modo:** supervisada — el usuario la trabajó en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #362
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-30 08:11
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
