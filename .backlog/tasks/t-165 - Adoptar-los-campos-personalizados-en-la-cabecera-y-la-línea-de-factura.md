---
id: T-165
title: Adoptar los campos personalizados en la cabecera y la línea de factura
status: Done
assignee: []
created_date: '2026-09-18 21:12'
updated_date: '2026-10-11 17:03'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-23
dependencies:
  - T-163
  - T-164
  - T-125
  - T-126
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 43001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los campos no estándar de cada cliente, en IAG7 el localizador por línea y el código de reparto por cabecera, deben guardarse como campos personalizados para poder editarlos, compararlos en reglas y filtrarlos.
Evidencia: decisión del propietario del 2026-09-18; regla de reparto del PDF por código del documento de requisitos de IAG7.
Hecho cuando: cabecera y línea declaran hasCustomFields, el evento factura extraída y el motor de reglas trabajan con esos valores, y el núcleo del portal sigue sin nombrar ningún campo de cliente.

Test command: pnpm --filter aurora-back test business-partner-portal

Files to touch:
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
- blueprint/business-partner-portal/purchase-invoice-position.aurora.yaml
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 purchase-invoice-header y purchase-invoice-position declaran hasCustomFields y sus tablas satélite están migradas
- [x] #2 Los campos adicionales que se piden al OCR salen de las definiciones activas de esas dos entidades
- [x] #3 El portal inscribe en el motor de reglas los campos personalizados de la factura como elementos comparables, leídos por el puerto
- [x] #4 Las definiciones del localizador y del código de reparto se crean como datos del cliente, no en el código del portal
- [x] #5 Los ficheros .origin de la regeneración están conciliados
- [x] #6 La lista de campos adicionales del job de extracción deja de leerse de key-value y sale de las definiciones activas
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
## Evidencia de los criterios

- #1: hasCustomFields en blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml:9 y purchase-invoice-position.aurora.yaml:9; migración backend/src/database/migrations/drizzle/20261011161120_add-purchase-invoice-custom-field-values aplicada en la e2e (app.e2e-spec.ts en verde).
- #2: business-partner-portal-supplier-document-extraction.worker.ts:340 readExtraFieldNames() lee las definiciones activas de cabecera y línea por TOOLS_CUSTOM_FIELD_DEFINITION_READER.listActiveDefinitions.
- #3: business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:235 y :470; campo CF_<id de definición> resuelto con TOOLS_CUSTOM_FIELD_VALUE_STORE.readByKey.
- #4: ninguna definición ni nombre de campo de cliente en el código del portal (grep sin resultados); las definiciones de IAG7 quedan para T-169.
- #5: catalyst origin list sin ficheros .origin; locks actualizados.
- #6: clave key-value y su seed retiradas; spec del worker «never reads the extra field names from key-value».
- Tests: business-partner-portal 1128 en verde; cli 3618 en verde; e2e del portal 103 en verde. Revisión judgment-day aprobada tras una ronda. PR #437.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la tarea
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #437
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-11 17:03
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
