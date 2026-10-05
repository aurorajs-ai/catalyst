---
id: T-144
title: Crear el registro de trazabilidad de la factura
status: In Progress
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-05 10:36'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-141
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 22001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F14) exige consultar desde la factura todo lo que le ha ocurrido: cambios de estado, reglas y acciones ejecutadas con sus parámetros, envíos a SAP con acuse o error, y archivado. Sustituye a un panel de observabilidad.
Evidencia: PRD IAG7 F14; ningún módulo del portal registra eventos de la factura.
Hecho cuando: la ficha de la factura muestra una línea de tiempo con todos esos eventos, y el historial de estados viene de la máquina de estados.

Test command: pnpm --filter aurora-back test business-partner-portal/purchase-invoice-trace

Files to touch:
- cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-trace/
- backend/src/@api/business-partner-portal/purchase-invoice-trace/
- backend/src/@app/business-partner-portal/shared/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El módulo de traza es hijo de la cabecera y guarda tipo de evento, momento, autor o sistema, y un detalle jsonb
- [ ] #2 Un servicio registra el resultado de una ejecución del motor de reglas como una fila por acción, con sus parámetros y su resultado
- [ ] #3 La traza no admite update ni delete por la API
- [ ] #4 La ficha de la factura muestra en orden temporal la traza propia junto con el historial de estados
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
