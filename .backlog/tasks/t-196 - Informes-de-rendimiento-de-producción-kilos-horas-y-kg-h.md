---
id: T-196
title: 'Informes de rendimiento de producción (kilos, horas y kg/h)'
status: To Do
assignee: []
created_date: '2026-09-24 22:40'
updated_date: '2026-09-24 22:40'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:production-planning'
milestone: m-24
dependencies:
  - T-195
documentation:
  - .backlog/docs/tradichem/doc-11 - PRD_aurora_production_planning.md
priority: high
type: feature
ordinal: 71001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD de Tradichem pide tres informes de rendimiento (kilos, horas y kg/h) a partir del diario de fabricación, filtrables por fechas y exportables a Excel.
Evidencia: .backlog/docs/tradichem/doc-11, sección Informes. No existe ningún cubo sobre production-planning.
Hecho cuando: los tres informes aparecen en el catálogo de informes y devuelven cifras correctas sobre los eventos del rango de fechas elegido.
Pendiente declarado (no se construye): kg/h neto, solo máquinas y procesos con peso.

Test command: pnpm --filter aurora-back test -- src/@app/production-planning/production-order-position-event/

Files to touch:
- backend/src/@app/production-planning/production-order-position-event/infrastructure/cubes/
- backend/src/@api/production-planning/production-planning.module.ts
- backend/src/@app/reporting/reporting.seed.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe un cubo sobre production-order-position-event con tenantColumns vacío y permiso productionPlanning.productionOrderPositionEvent.get
- [ ] #2 El cubo expone las dimensiones producto, lote (batch), usuario (nombre y apellidos), equipo y proceso
- [ ] #3 Medidas: kilos = SUM(total_weight)/1000, horas = SUM(total_duration)/3600, y kg/h bruto como ratio de ambas sobre todos los eventos
- [ ] #4 Filtro de fechas: un evento entra solo si desde <= start_at y end_at <= hasta, con hasta incluyendo el día completo
- [ ] #5 Tres systemReports: producto|lote|usuario|equipo|proceso, producto|equipo|proceso y usuario|equipo|proceso
- [ ] #6 Los informes pertenecen a una categoría nueva Producción y usan resultMode client
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
