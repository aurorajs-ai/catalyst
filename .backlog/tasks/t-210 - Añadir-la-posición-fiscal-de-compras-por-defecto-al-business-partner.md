---
id: T-210
title: Añadir la posición fiscal de compras por defecto al business partner
status: Done
assignee: []
created_date: '2026-09-28 10:13'
updated_date: '2026-09-28 22:33'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies:
  - T-124
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 82001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la posición fiscal de una factura (antes «tipo de operación») solo se puede preseleccionar desde el país del proveedor y el de la sociedad (PRD F6). El país no distingue un autónomo con retención de una empresa, un subcontratista con inversión del sujeto pasivo (ISP) de uno sin ella, ni una empresa intracomunitaria sin VIES de una con VIES. En esos casos el revisor corrige la cabecera a mano en cada factura del mismo proveedor.
Evidencia: FacturaDirecta guarda en cada contacto una posición fiscal por defecto por papel (`fiscalPositions.purchases` y `fiscalPositions.sales`, esquema `Contact` de https://app.facturadirecta.com/openapi.json) y la copia a la cabecera del documento. T-124 adopta su modelo de impuestos y renombra operation-type a fiscal-position.
Hecho cuando: business-partner tiene una posición fiscal de compras por defecto, opcional, propia del portal (la sincronización con SAP de F11 no la escribe), visible y editable en la ficha del proveedor.
Alcance: solo el lado de compras, porque el PRD no trata ventas. La lógica que copia este valor a la cabecera de la factura al identificar al proveedor no está en esta tarea: pertenece a la identificación del proveedor (T-142) o a la cabecera (T-125).

Test command: pnpm --filter aurora-back test business-partner-portal/business-partner

Files to touch:
- blueprint/business-partner-portal/business-partner.aurora.yaml
- backend/src/@app/business-partner-portal/business-partner/
- backend/src/@api/business-partner-portal/business-partner/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
- frontend/public/i18n/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La ficha y el listado del proveedor muestran la posición fiscal de compras y el formulario la deja elegir o vaciar
- [x] #2 La sincronización de proveedores desde SAP no escribe ni borra purchasesFiscalPositionId
- [x] #3 Los ficheros .origin de la regeneración están conciliados y la provisión del IamTenant hijo (BR-BPP-001) sigue funcionando
- [x] #4 La migración está generada y pnpm db:check pasa
- [x] #5 business-partner declara purchasesFiscalPositionId: many-to-one nullable a fiscal/position (el módulo que creó T-124; business-partner-portal/fiscal-position no existe), con índice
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
Evidencia de los criterios (rama task/T-210):
- #5 (YAML): blueprint/business-partner-portal/business-partner.aurora.yaml:77-92 — id nullable, índice bpp_business_partner_purchases_fiscal_position_id, many-to-one a fiscal/position con avoidConstraint (misma forma que la relación a iam/tenant); relación entre BC en backend/src/@config/drizzle/aurora-drizzle-schema.ts (crossBcRelations).
- #1 (UI): columna en business-partner.columns.ts:77-92 con relación precargada; campo search-select con [showClear] en business-partner-form.component.ts:218-235; vaciar envía null (Obj.diffAtomic emite null). search-select gana la entrada opcional showClear (por defecto false), con test y story.
- #2 (SAP): ningún código escribe proveedores de business-partner-portal desde SAP; el único proyector (@bridges/partner/partner-replica) escribe PartnerReplica. La proyección al portal es T-157, que tiene un comentario para conservar el campo.
- #3 (.origin y BR-BPP-001): no queda ningún .origin; handlers create/update y repositorio conservan HEAD; el grupo tenant del DTO y del formulario sigue; tests del BC 24 ficheros / 197 tests en verde.
- #4 (migración): 20260928210730_add-business-partner-purchases-fiscal-position (ADD COLUMN + CREATE INDEX); pnpm db:check: «Sin drift».
- Revisión: dos jueces judgment-day (hay migración) + /code-review medium. Aviso real verificado: el resolver de listado carga opciones que el listado no usa; nace en la plantilla .resolvers.ts.eta → T-217. Hallazgo del code-review «la ruta no resuelve sin fiscal.position.get» refutado: apollo.factory.ts:283 fija errorPolicy 'all' para query.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la tarea; regeneración con conciliación grande de .origin
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #346
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-28 22:33
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
