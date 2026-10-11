---
id: T-165
title: Adoptar los campos personalizados en la cabecera y la línea de factura
status: In Progress
assignee: []
created_date: '2026-09-18 21:12'
updated_date: '2026-10-11 15:25'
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
- cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
- cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 purchase-invoice-header y purchase-invoice-position declaran hasCustomFields y sus tablas satélite están migradas
- [ ] #2 Los campos adicionales que se piden al OCR salen de las definiciones activas de esas dos entidades
- [ ] #3 El portal inscribe en el motor de reglas los campos personalizados de la factura como elementos comparables, leídos por el puerto
- [ ] #4 Las definiciones del localizador y del código de reparto se crean como datos del cliente, no en el código del portal
- [ ] #5 Los ficheros .origin de la regeneración están conciliados
- [ ] #6 La lista de campos adicionales del job de extracción deja de leerse de key-value y sale de las definiciones activas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
