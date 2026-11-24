---
id: T-218
title: Retirar los módulos sales-invoice-header y sales-invoice-position del portal
status: Done
assignee: []
created_date: '2026-09-29 08:26'
updated_date: '2026-09-29 09:17'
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
Evidencia: ningún otro YAML ni módulo depende de ellos; solo apuntan a `business-partner` (medido con grep sobre blueprint/, backend/src y frontend/src el 2026-09-29). El CLI no tiene comando para eliminar un módulo, así que la retirada es manual.
Hecho cuando: los dos módulos no existen en YAML, backend, frontend ni base de datos, y el backend y el frontend compilan y arrancan sin ellos. Los módulos `purchase-invoice-*` no se tocan.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- blueprint/business-partner-portal/sales-invoice-header.aurora.yaml
- blueprint/business-partner-portal/sales-invoice-position.aurora.yaml
- blueprint/business-partner-portal/CONTEXT.md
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
- [x] #1 Los YAML sales-invoice-header y sales-invoice-position no existen en blueprint/business-partner-portal/ y CONTEXT.md no los menciona
- [x] #2 No queda ninguna referencia a SalesInvoiceHeader/SalesInvoicePosition en backend/src ni frontend/src, salvo en migraciones Drizzle anteriores
- [x] #3 Una migración Drizzle nueva borra las tablas de cabecera y posición de factura de venta
- [x] #4 Las claves i18n de los dos módulos se retiran de navigation y business-partner-portal (es y en)
- [x] #5 El backend y el frontend compilan (tsc --noEmit / build) sin errores
- [x] #6 Los módulos purchase-invoice-header y purchase-invoice-position quedan intactos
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
Evidencia de los criterios (commits 1d3ddf412 y e032af539):
- CA1: los YAML y los 4 ficheros de lock borrados; grep de sales-invoice en CONTEXT.md sin resultados.
- CA2: rg --hidden sobre backend/src, frontend/src, frontend/public, packages/cli/src, blueprint, docs y openspec/specs sin resultados fuera de migraciones antiguas.
- CA3: migración 20260929083655_drop-bpp-sales-invoice (solo los dos DROP TABLE); db:check sin drift. Además 20260929083952_purge-bpp-sales-invoice-rows borra los 12 permisos y sus 12 asignaciones a roles medidos en la base de desarrollo, con el mismo patrón que purge-biller-rows.
- CA4: bloques sales-invoice-* retirados de business-partner-portal/{es,en}.json y claves SalesInvoice* de navigation/{es,en}.json.
- CA5: tsc --noEmit con tsconfig.build.json (backend) y tsconfig.app.json (frontend): 0 errores. vitest src/@app/business-partner-portal/: 23 ficheros, 193 tests en verde.
- CA6: los árboles purchase-invoice-* del backend y del frontend, sus YAML, locks y permisos siguen intactos (confirmado por el juez).
Revisión: judgment-day (un juez) y /code-review medium; los dos hallaron solo la fila de 3 celdas en CONTEXT.md, corregida en e032af539.

## Registro de ejecución

- **Modo:** supervisada — migración que borra tablas y permisos de la base compartida; trabajada en sesión
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #351
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-29 09:17
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
