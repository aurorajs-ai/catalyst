---
id: T-143
title: Controlar las facturas duplicadas por NIF del proveedor y número de factura
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-07 07:20'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-142
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 21001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F7) detecta una factura ya recibida por NIF del proveedor más número de factura, la marca como duplicada, avisa y permite forzar su continuación.
Evidencia: PRD IAG7 F7 y estado Duplicada de la sección 3.
Hecho cuando: la segunda factura con el mismo NIF y número queda en Duplicada, se avisa a los contactos suscritos y un usuario con permiso puede forzarla.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La comprobación decide con un count sobre NIF y número, no con una lectura paginable
- [x] #2 El número de factura se compara normalizado, con test de mayúsculas y espacios
- [x] #3 La duplicada emite el aviso duplicidad
- [x] #4 Forzar es una additionalApi declarada en el YAML, con permiso propio, y devuelve la factura al flujo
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
Evidencia de los criterios (rama task/T-143, commit f0918d7b2):
- #1 COUNT: `db.$count` con filtro SQL en `shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.ts:86`; solo cuenta facturas recibidas antes (`rowId <`, :40).
- #2 Normalización: mayúsculas y sin espacios en `business-partner-portal-supplier-invoice-number-key.function.ts:19`; test de mayúsculas, espacios, tabuladores, NBSP, \\r, \\f y \\v en su spec. Medido en Postgres: la expresión SQL da el mismo resultado.
- #3 Aviso: `DUPLICATE_INVOICE` tras el movimiento a DUPLICATE (duplicate.service.ts:97).
- #4 Forzar: additionalApi `force-duplicate` (purchase-invoice-header.aurora.yaml:381), permiso propio `forceDuplicate` (seed :279, @Auth en controller :25 y resolver :23), transición manual con rol (handler :92) y reidentificación (:100). El campo `isDuplicateForced` evita el bucle; la transición genérica rechaza salir de DUPLICATE (409).
- Regla nueva BR-BPP-PURCHASE-INVOICE-HEADER-009; BR-007 actualizada.
- DoD: `pnpm --filter aurora-back test business-partner-portal/shared` 264/264; BC completo 713/713; Prettier limpio en el diff (graphql.ts y snapshot.json de drizzle ya estaban sin formatear en main); hr:lint-barrels sin violaciones blocking.
- Revisión: judgment-day (2 jueces, 2 rondas) APROBADO; /security-review sin hallazgos; /code-review medium filtrado por YAGNI.
- Seguimiento (sin incidente): la guarda de DUPLICATE está repetida en los handlers transition y force-duplicate; podría extraerse junto a `businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable`. Fuera de alcance: botón «Forzar» y campo en el frontend.

PR: https://github.com/avvale/aurora-catalyst/pull/413

## Registro de ejecución

- **Modo:** supervisada — el propietario la trabajó en sesión interactiva con /task aunque la etiqueta era mode:headless
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #413
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-07 07:20
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
