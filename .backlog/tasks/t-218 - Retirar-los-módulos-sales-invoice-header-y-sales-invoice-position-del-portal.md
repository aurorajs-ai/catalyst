---
id: T-218
title: Retirar los módulos sales-invoice-header y sales-invoice-position del portal
status: In Progress
assignee: []
created_date: '2026-09-29 08:26'
updated_date: '2026-09-29 08:26'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies: []
priority: medium
type: chore
ordinal: 90001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los módulos `sales-invoice-header` y `sales-invoice-position` del BC business-partner-portal no se van a usar y se han quedado desactualizados respecto al modelo de factura actual. Cada regen, migración o cambio transversal del BC tiene que arrastrarlos.
Evidencia: ningún otro YAML ni módulo depende de ellos; solo apuntan a `business-partner` (medido con grep sobre cliter/, backend/src y frontend/src el 2026-09-29). El CLI no tiene comando para eliminar un módulo, así que la retirada es manual.
Hecho cuando: los dos módulos no existen en YAML, backend, frontend ni base de datos, y el backend y el frontend compilan y arrancan sin ellos. Los módulos `purchase-invoice-*` no se tocan.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- cliter/business-partner-portal/sales-invoice-header.aurora.yaml
- cliter/business-partner-portal/sales-invoice-position.aurora.yaml
- cliter/business-partner-portal/CONTEXT.md
- backend/src/@app/business-partner-portal/sales-invoice-header/
- backend/src/@app/business-partner-portal/sales-invoice-position/
- backend/src/@api/business-partner-portal/sales-invoice-header/
- backend/src/@api/business-partner-portal/sales-invoice-position/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@app/business-partner-portal/index.ts
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@config/drizzle/aurora-field-schemas.ts
- backend/src/@api/graphql.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/sales-invoice-header/
- frontend/src/app/domains/admin/apps/business-partner-portal/sales-invoice-position/
- frontend/src/app/domains/admin/apps/business-partner-portal/business-partner-portal.routes.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/business-partner-portal.navigation.ts
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/navigation/es.json
- frontend/public/i18n/navigation/en.json
- frontend/public/i18n/business-partner-portal/es.json
- frontend/public/i18n/business-partner-portal/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los YAML sales-invoice-header y sales-invoice-position no existen en cliter/business-partner-portal/ y CONTEXT.md no los menciona
- [ ] #2 No queda ninguna referencia a SalesInvoiceHeader/SalesInvoicePosition en backend/src ni frontend/src, salvo en migraciones Drizzle anteriores
- [ ] #3 Una migración Drizzle nueva borra las tablas de cabecera y posición de factura de venta
- [ ] #4 Las claves i18n de los dos módulos se retiran de navigation y business-partner-portal (es y en)
- [ ] #5 El backend y el frontend compilan (tsc --noEmit / build) sin errores
- [ ] #6 Los módulos purchase-invoice-header y purchase-invoice-position quedan intactos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
